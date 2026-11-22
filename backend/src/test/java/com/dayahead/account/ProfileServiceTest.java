package com.dayahead.account;

import java.util.UUID;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class ProfileServiceTest {
    private final AccountRepository accounts = mock(AccountRepository.class);
    private final ProfileService profiles = new ProfileService(accounts);
    private final UUID user = UUID.randomUUID();

    @Test
    void savesATrimmedName() {
        when(accounts.updateProfile(any(), any())).thenReturn(true);
        assertThat(profiles.update(user, new Profile("  Alex  ", "🦊"))).contains(new Profile("Alex", "🦊"));
        verify(accounts).updateProfile(user, new Profile("Alex", "🦊"));
    }

    @Test
    void refusesMissingOrUnsafeValues() {
        for (Profile invalid : new Profile[] {
                new Profile(null, "🦊"), new Profile("Alex", null), new Profile("Alex", " "),
                new Profile("x".repeat(41), "🦊"), new Profile("Al\u0007ex", "🦊"),
                new Profile("Alex", "🦊".repeat(33))}) {
            assertThatThrownBy(() -> profiles.update(user, invalid))
                    .as(String.valueOf(invalid)).isInstanceOf(IllegalArgumentException.class);
        }
        verifyNoInteractions(accounts);
    }
}
