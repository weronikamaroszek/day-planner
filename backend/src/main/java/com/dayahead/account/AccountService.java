package com.dayahead.account;

import java.util.UUID;
import java.util.regex.Pattern;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AccountService {
    private static final Pattern EMAIL = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
    private final AccountRepository accounts;
    private final PasswordEncoder passwords;

    public AccountService(AccountRepository accounts, PasswordEncoder passwords) {
        this.accounts = accounts;
        this.passwords = passwords;
    }

    public UUID register(String email, String password) {
        if (email == null || password == null) throw new IllegalArgumentException("Invalid account details");
        String normalized = AccountRules.normalizeEmail(email);
        int length = password.codePointCount(0, password.length());
        if (normalized.length() > AccountRules.MAX_EMAIL_LENGTH || !EMAIL.matcher(normalized).matches()
                || length < AccountRules.MIN_PASSWORD_LENGTH || AccountRules.isPasswordTooLong(password)) {
            throw new IllegalArgumentException("Invalid account details");
        }
        UUID id = UUID.randomUUID();
        String hash = passwords.encode(password);
        try {
            accounts.insert(id, normalized, hash);
        } catch (DuplicateKeyException exception) {
            throw new AccountAlreadyExistsException();
        }
        return id;
    }
}
