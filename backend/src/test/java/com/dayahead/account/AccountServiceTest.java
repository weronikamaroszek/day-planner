package com.dayahead.account;

import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

class AccountServiceTest {
    private final AccountRepository repository = mock(AccountRepository.class);
    private final PasswordEncoder encoder = mock(PasswordEncoder.class);
    private final AccountService service = new AccountService(repository, encoder);

    @Test
    void normalizesEmailAndOnlyStoresHash() {
        when(encoder.encode("a long password")).thenReturn("a-hash");
        var id = service.register("  PERSON@Example.com  ", "a long password");
        assertThat(id).isNotNull();
        verify(repository).insert(id, "person@example.com", "a-hash");
    }

    @Test
    void rejectsInvalidInputBeforeSaving() {
        assertThatThrownBy(() -> service.register("not-an-email", "a long password"))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> service.register("person@example.com", "short"))
                .isInstanceOf(IllegalArgumentException.class);
        verify(repository, never()).insert(any(), any(), any());
        verify(encoder, never()).encode(any());
    }
}
