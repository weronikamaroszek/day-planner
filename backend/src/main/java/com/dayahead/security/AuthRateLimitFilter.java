package com.dayahead.security;

import java.io.IOException;
import java.time.Clock;
import java.util.HashMap;
import java.util.Map;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.web.filter.OncePerRequestFilter;

/** Local-development protection; production needs a shared, proxy-aware limiter. */
public class AuthRateLimitFilter extends OncePerRequestFilter {
    private static final long WINDOW_MS = 60_000;
    private static final int MAX_ATTEMPTS = 10;
    private static final int MAX_CLIENTS = 10_000;
    private final Map<String, Window> windows = new HashMap<>();
    private final Clock clock;

    public AuthRateLimitFilter() { this(Clock.systemUTC()); }
    AuthRateLimitFilter(Clock clock) { this.clock = clock; }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String path = request.getServletPath();
        if (!"POST".equals(request.getMethod()) || !("/api/login".equals(path) || "/api/accounts".equals(path))) {
            chain.doFilter(request, response);
            return;
        }
        if (!allow(request.getRemoteAddr())) {
            response.setStatus(429);
            response.setHeader("Retry-After", "60");
            return;
        }
        chain.doFilter(request, response);
    }

    synchronized boolean allow(String address) {
        long now = clock.millis();
        windows.entrySet().removeIf(entry -> now - entry.getValue().start >= WINDOW_MS);
        Window current = windows.get(address);
        if (current == null) {
            if (windows.size() >= MAX_CLIENTS) return false;
            windows.put(address, new Window(now, 1));
            return true;
        }
        if (current.attempts >= MAX_ATTEMPTS) return false;
        windows.put(address, new Window(current.start, current.attempts + 1));
        return true;
    }

    private record Window(long start, int attempts) {}
}
