package com.clientflow.crm.security;

import com.clientflow.crm.exception.ApiError;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/** Fixed-window limiter per client address and endpoint: login 10/min, public enquiries 5/min. */
@Component
public class RateLimitFilter extends OncePerRequestFilter {

    private static final long WINDOW_MS = 60_000L;

    private record Bucket(long windowStart, int count) {}

    private final Map<String, Bucket> buckets = new ConcurrentHashMap<>();
    private final ObjectMapper objectMapper;

    public RateLimitFilter(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    private static int limitFor(String method, String path) {
        if (!"POST".equalsIgnoreCase(method)) return -1;
        if ("/api/v1/auth/login".equals(path)) return 10;
        if ("/api/v1/public/inquiries".equals(path)) return 5;
        return -1;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return limitFor(request.getMethod(), request.getRequestURI()) < 0;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        int max = limitFor(request.getMethod(), request.getRequestURI());
        String key = request.getRemoteAddr() + "|" + request.getRequestURI();
        long now = System.currentTimeMillis();
        Bucket bucket = buckets.merge(key, new Bucket(now, 1), (old, incoming) ->
                now - old.windowStart() >= WINDOW_MS
                        ? new Bucket(now, 1)
                        : new Bucket(old.windowStart(), old.count() + 1));
        if (bucket.count() > max) {
            response.setHeader("Retry-After", "60");
            ApiError.write(response, objectMapper, 429, "Too many requests. Please wait a minute and try again.");
            return;
        }
        chain.doFilter(request, response);
    }
}
