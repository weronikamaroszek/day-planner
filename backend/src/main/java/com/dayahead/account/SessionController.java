package com.dayahead.account;

import java.util.List;
import java.util.Map;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class SessionController {
    private final AccountAuthenticationService authentication;
    private final SecurityContextRepository contexts = new HttpSessionSecurityContextRepository();

    public SessionController(AccountAuthenticationService authentication) {
        this.authentication = authentication;
    }

    @PostMapping("/api/login")
    ResponseEntity<Map<String, String>> login(@RequestBody AccountController.Registration request,
            HttpServletRequest servletRequest, HttpServletResponse servletResponse) {
        var id = authentication.authenticate(request.email(), request.password());
        if (id.isEmpty()) {
            return ResponseEntity.status(401).body(Map.of("message", "Invalid credentials"));
        }
        HttpSession existing = servletRequest.getSession(false);
        if (existing != null) existing.invalidate();
        var context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(id.get().toString(), null, List.of()));
        SecurityContextHolder.setContext(context);
        contexts.saveContext(context, servletRequest, servletResponse);
        return ResponseEntity.ok(Map.of("message", "Signed in"));
    }

    @GetMapping("/api/me")
    Map<String, String> me(Authentication authentication) {
        return Map.of("id", authentication.getName());
    }

    @PostMapping("/api/logout")
    ResponseEntity<Void> logout(HttpServletRequest request) {
        var session = request.getSession(false);
        if (session != null) session.invalidate();
        SecurityContextHolder.clearContext();
        return ResponseEntity.noContent().build();
    }
}
