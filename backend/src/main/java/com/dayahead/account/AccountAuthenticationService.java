package com.dayahead.account;

import java.util.Optional;
import java.util.UUID;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AccountAuthenticationService {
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
        boolean matches = passwords.matches(password, account.map(AccountCredentials::passwordHash).orElse(dummyHash));
        return matches ? account.map(AccountCredentials::id) : Optional.empty();
    }
}
