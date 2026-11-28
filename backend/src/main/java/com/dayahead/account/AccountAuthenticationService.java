package com.dayahead.account;

import java.util.Optional;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AccountAuthenticationService {
    private static final Logger log = LoggerFactory.getLogger(AccountAuthenticationService.class);
    private final AccountRepository accounts;
    private final PasswordEncoder passwords;
    private final String dummyHash;

    public AccountAuthenticationService(AccountRepository accounts, PasswordEncoder passwords) {
        this.accounts = accounts;
        this.passwords = passwords;
        this.dummyHash = passwords.encode(UUID.randomUUID().toString());
    }

    public Optional<UUID> authenticate(String email, String password) {
        if (email == null || password == null) return Optional.empty();
        String normalized = AccountRules.normalizeEmail(email);
        if (normalized.length() > AccountRules.MAX_EMAIL_LENGTH || AccountRules.isPasswordTooLong(password)) {
            return Optional.empty();
        }
        var account = accounts.findCredentials(normalized);
        // A missing account is checked against a dummy hash, so the answer takes as long as for a real one.
        boolean matches = passwords.matches(password, account.map(AccountCredentials::passwordHash).orElse(dummyHash));
        if (!matches || account.isEmpty()) return Optional.empty();
        upgradeHashIfOutdated(account.get(), password);
        return Optional.of(account.get().id());
    }

    /** Only at sign-in is the plain password known, so this is the one moment an old hash can be replaced. */
    private void upgradeHashIfOutdated(AccountCredentials account, String password) {
        if (!passwords.upgradeEncoding(account.passwordHash())) return;
        try {
            accounts.updatePasswordHash(account.id(), passwords.encode(password));
        } catch (DataAccessException exception) {
            // The old hash still works, so sign-in goes on; the next sign-in tries again.
            log.warn("Could not upgrade the password hash for account {}", account.id(), exception);
        }
    }
}
