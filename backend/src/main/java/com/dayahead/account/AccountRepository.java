package com.dayahead.account;

import java.util.UUID;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class AccountRepository {
    private final JdbcTemplate jdbc;

    public AccountRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public void insert(UUID id, String email, String passwordHash) {
        jdbc.update("INSERT INTO app_user (id, email, password_hash) VALUES (?, ?, ?)",
                id, email, passwordHash);
    }

    public Optional<AccountCredentials> findCredentials(String email) {
        return jdbc.query("SELECT id, email, password_hash FROM app_user WHERE email = ?",
                (rs, row) -> new AccountCredentials(rs.getObject("id", UUID.class),
                        rs.getString("email"), rs.getString("password_hash")), email)
                .stream().findFirst();
    }
}
