package com.dayahead.account;

import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Service;

@Service
public class ProfileService {
    private static final int MAX_NAME_LENGTH = 40;
    private static final int MAX_PROFILE_EMOJI_CODE_POINTS = 32;
    private final AccountRepository accounts;

    public ProfileService(AccountRepository accounts) {
        this.accounts = accounts;
    }

    public Optional<Profile> find(UUID user) {
        return accounts.findProfile(user);
    }

    /**
     * Saves a new name and profile emoji. The name is trimmed; control characters are refused in both.
     *
     * @return the saved profile, or empty if the account no longer exists
     * @throws IllegalArgumentException if the name or profile emoji breaks the rules
     */
    public Optional<Profile> update(UUID user, Profile profile) {
        String emoji = profile.profileEmoji();
        if (profile.name() == null || emoji == null || emoji.isBlank()
                || emoji.codePointCount(0, emoji.length()) > MAX_PROFILE_EMOJI_CODE_POINTS
                || hasControlCharacters(emoji))
            throw new IllegalArgumentException("Invalid profile emoji");
        String name = profile.name().strip();
        if (name.length() > MAX_NAME_LENGTH || hasControlCharacters(name))
            throw new IllegalArgumentException("Invalid name");
        var saved = new Profile(name, emoji);
        return accounts.updateProfile(user, saved) ? Optional.of(saved) : Optional.empty();
    }

    private static boolean hasControlCharacters(String text) {
        return text.codePoints().anyMatch(Character::isISOControl);
    }
}
