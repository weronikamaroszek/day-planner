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

    public void updatePasswordHash(UUID id, String passwordHash) {
        jdbc.update("UPDATE app_user SET password_hash = ? WHERE id = ?", passwordHash, id);
    }

    public Optional<AccountCredentials> findCredentials(String email) {
        return jdbc.query("SELECT id, email, password_hash FROM app_user WHERE email = ?",
                (rs, row) -> new AccountCredentials(rs.getObject("id", UUID.class),
                        rs.getString("email"), rs.getString("password_hash")), email)
                .stream().findFirst();
    }

    public Optional<Profile> findProfile(UUID id) {
        return jdbc.query("SELECT display_name, profile_emoji FROM app_user WHERE id = ?",
                (rs, row) -> new Profile(rs.getString("display_name"), rs.getString("profile_emoji")), id)
                .stream().findFirst();
    }

    /** @return false if no account has this id */
    public boolean updateProfile(UUID id, Profile profile) {
        return jdbc.update("UPDATE app_user SET display_name = ?, profile_emoji = ? WHERE id = ?",
                profile.name(), profile.profileEmoji(), id) == 1;
    }
}
