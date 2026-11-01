package com.dayahead.account;

import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.*;

class RegistrationPolicyTest {
    private final AccountRepository repository = mock(AccountRepository.class);

    @Test
    void closedWhenNoEmailIsConfigured() {
        var policy = new RegistrationPolicy(repository, "");
        assertThat(policy.isOpen()).isFalse();
        assertThat(policy.permits("owner@example.com")).isFalse();
    }

    @Test
    void permitsOnlyTheConfiguredEmailIgnoringCaseAndSpaces() {
        when(repository.findCredentials("owner@example.com")).thenReturn(Optional.empty());
        var policy = new RegistrationPolicy(repository, " Owner@Example.com ");
        assertThat(policy.permits("  OWNER@example.COM ")).isTrue();
        assertThat(policy.permits("someone@example.com")).isFalse();
        assertThat(policy.permits(null)).isFalse();
    }

    @Test
    void closesOnceTheOwnerAccountExists() {
        when(repository.findCredentials("owner@example.com"))
                .thenReturn(Optional.of(new AccountCredentials(UUID.randomUUID(), "owner@example.com", "hash")));
        var policy = new RegistrationPolicy(repository, "owner@example.com");
        assertThat(policy.isOpen()).isFalse();
        assertThat(policy.permits("owner@example.com")).isFalse();
    }
}
