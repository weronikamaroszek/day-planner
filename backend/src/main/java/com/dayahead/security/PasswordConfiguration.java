package com.dayahead.security;

import java.util.Map;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.DelegatingPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.crypto.password.Pbkdf2PasswordEncoder;
import org.springframework.security.crypto.password.Pbkdf2PasswordEncoder.SecretKeyFactoryAlgorithm;

/**
 * New hashes start with the algorithm's id, for example {@code {pbkdf2-sha256-600k}...}, so the
 * algorithm can be changed later without breaking stored passwords.
 *
 * <p>Older hashes have no prefix and were made with Spring Security's 5.8 PBKDF2 defaults (310,000
 * iterations). They still match, and {@code upgradeEncoding} reports them, so sign-in can re-hash them.
 */
@Configuration
public class PasswordConfiguration {
    /** PBKDF2-HMAC-SHA256 with 600,000 iterations, as OWASP recommends. Change the id when changing the settings. */
    static final String CURRENT = "pbkdf2-sha256-600k";

    @Bean
    PasswordEncoder passwordEncoder() {
        Map<String, PasswordEncoder> encoders = Map.of(
                CURRENT, new Pbkdf2PasswordEncoder("", 16, 600_000, SecretKeyFactoryAlgorithm.PBKDF2WithHmacSHA256));
        var delegating = new DelegatingPasswordEncoder(CURRENT, encoders);
        // Hashes saved before the prefix existed.
        delegating.setDefaultPasswordEncoderForMatches(Pbkdf2PasswordEncoder.defaultsForSpringSecurity_v5_8());
        return delegating;
    }
}
