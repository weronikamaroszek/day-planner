package com.dayahead.security;

import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.crypto.password.Pbkdf2PasswordEncoder;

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

    @Test
    void newHashesNameTheirAlgorithmAndNeedNoUpgrade() {
        String hash = encoder.encode("a long and unique passphrase");

        assertThat(hash).startsWith("{" + PasswordConfiguration.CURRENT + "}");
        assertThat(encoder.upgradeEncoding(hash)).isFalse();
    }

    @Test
    void hashesFromBeforeThePrefixStillMatchAndAskForAnUpgrade() {
        String password = "a long and unique passphrase";
        String oldHash = Pbkdf2PasswordEncoder.defaultsForSpringSecurity_v5_8().encode(password);

        assertThat(encoder.matches(password, oldHash)).isTrue();
        assertThat(encoder.matches("incorrect password", oldHash)).isFalse();
        assertThat(encoder.upgradeEncoding(oldHash)).isTrue();
    }
}
