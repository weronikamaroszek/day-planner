package com.dayahead.security;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.assertThat;

class AuthRateLimitFilterTest {
    @Test
    void limitsAttemptsPerAddress() {
        var filter = new AuthRateLimitFilter(Clock.fixed(Instant.parse("2026-01-01T00:00:00Z"), ZoneOffset.UTC));
        for (int i = 0; i < 10; i++) assertThat(filter.allow("127.0.0.1")).isTrue();
        assertThat(filter.allow("127.0.0.1")).isFalse();
        assertThat(filter.allow("127.0.0.2")).isTrue();
    }
}
