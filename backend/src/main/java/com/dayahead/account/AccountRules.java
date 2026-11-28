package com.dayahead.account;

import java.nio.charset.StandardCharsets;
import java.util.Locale;

/** Rules shared by registration, sign-in and the registration policy, so they cannot drift apart. */
final class AccountRules {
    static final int MAX_EMAIL_LENGTH = 320;
    /** Counted in characters (code points), so an emoji counts as one. */
    static final int MIN_PASSWORD_LENGTH = 12;
    /** UTF-8 bytes. Stops very long passwords from making hashing slow on purpose. */
    static final int MAX_PASSWORD_BYTES = 1024;

    private AccountRules() {}

    /** The same address always finds the same account, whatever spaces or letter case were typed. */
    static String normalizeEmail(String email) {
        return email.strip().toLowerCase(Locale.ROOT);
    }

    static boolean isPasswordTooLong(String password) {
        return password.getBytes(StandardCharsets.UTF_8).length > MAX_PASSWORD_BYTES;
    }
}
