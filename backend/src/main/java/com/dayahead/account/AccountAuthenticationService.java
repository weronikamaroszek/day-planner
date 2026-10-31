package com.dayahead.account;

import java.nio.charset.StandardCharsets;
import java.util.Locale;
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
        if (email == null || password == null || email.length() > 320
                || password.getBytes(StandardCharsets.UTF_8).length > 1024) {
            return Optional.empty();
        }
        var account = accounts.findCredentials(email.strip().toLowerCase(Locale.ROOT));
        boolean matches = passwords.matches(password, account.map(AccountCredentials::passwordHash).orElse(dummyHash));
        return matches ? account.map(AccountCredentials::id) : Optional.empty();
    }
}
