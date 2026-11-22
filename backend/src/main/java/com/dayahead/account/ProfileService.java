package com.dayahead.account;

import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Service;

@Service
public class ProfileService {
    private static final int MAX_NAME_LENGTH = 40;
    private static final int MAX_AVATAR_CODE_POINTS = 32;
    private final AccountRepository accounts;

    public ProfileService(AccountRepository accounts) {
        this.accounts = accounts;
    }

    public Optional<Profile> find(UUID user) {
        return accounts.findProfile(user);
    }

    /**
     * Saves a new name and avatar. The name is trimmed; control characters are refused in both.
     *
     * @return the saved profile, or empty if the account no longer exists
     * @throws IllegalArgumentException if the name or avatar breaks the rules
     */
    public Optional<Profile> update(UUID user, Profile profile) {
        if (profile.name() == null || profile.avatar() == null || profile.avatar().isBlank()
                || profile.avatar().codePointCount(0, profile.avatar().length()) > MAX_AVATAR_CODE_POINTS
                || hasControlCharacters(profile.avatar()))
            throw new IllegalArgumentException("Invalid avatar");
        String name = profile.name().strip();
        if (name.length() > MAX_NAME_LENGTH || hasControlCharacters(name))
            throw new IllegalArgumentException("Invalid name");
        var saved = new Profile(name, profile.avatar());
        return accounts.updateProfile(user, saved) ? Optional.of(saved) : Optional.empty();
    }

    private static boolean hasControlCharacters(String text) {
        return text.codePoints().anyMatch(Character::isISOControl);
    }
}
