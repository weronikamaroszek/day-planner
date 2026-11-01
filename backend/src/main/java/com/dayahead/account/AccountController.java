package com.dayahead.account;

import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class AccountController {
    private final AccountService accounts;
    private final RegistrationPolicy registration;

    public AccountController(AccountService accounts, RegistrationPolicy registration) {
        this.accounts = accounts;
        this.registration = registration;
    }

    @GetMapping("/api/csrf")
    public CsrfToken csrf(CsrfToken token) {
        return token;
    }

    @GetMapping("/api/registration")
    public Map<String, Boolean> registrationStatus() {
        return Map.of("open", registration.isOpen());
    }

    @PostMapping("/api/accounts")
    public ResponseEntity<Map<String, String>> register(@RequestBody Registration request) {
        if (!registration.permits(request.email())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Registration is closed"));
        }
        try {
            accounts.register(request.email(), request.password());
            return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("message", "Account created"));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid account details"));
        } catch (AccountAlreadyExistsException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", "Account cannot be created"));
        }
    }

    public record Registration(String email, String password) {}
}
