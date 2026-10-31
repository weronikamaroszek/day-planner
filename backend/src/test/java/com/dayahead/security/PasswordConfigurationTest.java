package com.dayahead.security;

import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.assertj.core.api.Assertions.assertThat;

class PasswordConfigurationTest {
    private final PasswordEncoder encoder = new PasswordConfiguration().passwordEncoder();

    @Test
    void storesUniqueHashesAndRejectsIncorrectPasswords() {
        String password = "a long and unique passphrase";
        String first = encoder.encode(password);
        String second = encoder.encode(password);

        assertThat(first).isNotEqualTo(password).isNotEqualTo(second);
        assertThat(encoder.matches(password, first)).isTrue();
        assertThat(encoder.matches("incorrect password", first)).isFalse();
    }
}
