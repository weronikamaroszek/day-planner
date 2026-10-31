package com.dayahead.account;

import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.*;

class AccountAuthenticationServiceTest {
    @Test
    void acceptsCorrectPasswordAndRejectsIncorrectOrMissingAccount() {
        var repository = mock(AccountRepository.class);
        var encoder = mock(PasswordEncoder.class);
        when(encoder.encode(anyString())).thenReturn("dummy-hash");
        var service = new AccountAuthenticationService(repository, encoder);
        var id = UUID.randomUUID();
        when(repository.findCredentials("person@example.com"))
                .thenReturn(Optional.of(new AccountCredentials(id, "person@example.com", "hash")));
        when(encoder.matches("correct password", "hash")).thenReturn(true);

        assertThat(service.authenticate(" PERSON@EXAMPLE.COM ", "correct password")).contains(id);
        assertThat(service.authenticate("person@example.com", "incorrect password")).isEmpty();
        assertThat(service.authenticate("unknown@example.com", "correct password")).isEmpty();
        verify(encoder).matches("correct password", "dummy-hash");
    }
}
