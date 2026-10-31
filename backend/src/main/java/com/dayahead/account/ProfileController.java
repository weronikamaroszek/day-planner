package com.dayahead.account;

import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/profile")
public class ProfileController {
    private final JdbcTemplate jdbc;

    public ProfileController(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    public record Profile(String name, String avatar) {}

    @GetMapping
    ResponseEntity<Profile> get(Authentication authentication) {
        return jdbc.query("SELECT display_name, avatar FROM app_user WHERE id = ?",
                (rs, row) -> new Profile(rs.getString("display_name"), rs.getString("avatar")),
                UUID.fromString(authentication.getName())).stream().findFirst()
                .map(ResponseEntity::ok).orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PutMapping
    ResponseEntity<Profile> update(Authentication authentication, @RequestBody Profile profile) {
        if (profile.name() == null || profile.avatar() == null || profile.avatar().isBlank()
                || profile.avatar().codePointCount(0, profile.avatar().length()) > 32
                || profile.avatar().codePoints().anyMatch(Character::isISOControl))
            return ResponseEntity.badRequest().build();
        String name = profile.name().strip();
        if (name.length() > 40 || name.codePoints().anyMatch(Character::isISOControl))
            return ResponseEntity.badRequest().build();
        int updated = jdbc.update("UPDATE app_user SET display_name = ?, avatar = ? WHERE id = ?",
                name, profile.avatar(), UUID.fromString(authentication.getName()));
        return updated == 1 ? ResponseEntity.ok(new Profile(name, profile.avatar())) : ResponseEntity.notFound().build();
    }
}
