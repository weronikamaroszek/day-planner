package com.dayahead.account;

import java.util.UUID;

// Internal data only: never return password hashes in API responses or logs.
public record AccountCredentials(UUID id, String email, String passwordHash) {
    @Override
    public String toString() {
        return "AccountCredentials[id=" + id + ", email=" + email + ", passwordHash=[redacted]]";
    }
}
