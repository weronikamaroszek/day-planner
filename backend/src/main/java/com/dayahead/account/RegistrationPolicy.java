package com.dayahead.account;

import java.util.Locale;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/** Owner-only registration: open for one configured email until that account exists. */
@Component
public class RegistrationPolicy {
    private final AccountRepository accounts;
    private final String allowedEmail;

    public RegistrationPolicy(AccountRepository accounts,
            @Value("${app.registration.allowed-email:}") String allowedEmail) {
        this.accounts = accounts;
        this.allowedEmail = normalize(allowedEmail);
    }

    public boolean isOpen() {
        return !allowedEmail.isEmpty() && accounts.findCredentials(allowedEmail).isEmpty();
    }

    public boolean permits(String email) {
        return email != null && isOpen() && allowedEmail.equals(normalize(email));
    }

    private static String normalize(String email) {
        return email == null ? "" : email.strip().toLowerCase(Locale.ROOT);
    }
}
