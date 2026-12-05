package com.campusos.auth.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

/**
 * Builds HttpOnly authentication cookies for JWT session transport.
 */
@Component
public class CookieUtil {

    private final String cookieName;
    private final boolean cookieSecure;
    private final String cookieSameSite;
    private final long expirationSeconds;

    public CookieUtil(
            @Value("${app.jwt.cookie-name}") String cookieName,
            @Value("${app.jwt.cookie-secure}") boolean cookieSecure,
            @Value("${app.jwt.cookie-same-site:}") String cookieSameSite,
            @Value("${app.jwt.expiration-ms}") long expirationMs
    ) {
        this.cookieName = cookieName;
        this.cookieSecure = cookieSecure;
        this.cookieSameSite = resolveSameSite(cookieSecure, cookieSameSite);
        this.expirationSeconds = Math.max(0L, expirationMs / 1000L);
    }

    public String getCookieName() {
        return cookieName;
    }

    public ResponseCookie createAuthCookie(String token) {
        return buildCookie(token, expirationSeconds);
    }

    public ResponseCookie clearAuthCookie() {
        return buildCookie("", 0L);
    }

    private ResponseCookie buildCookie(String value, long maxAgeSeconds) {
        return ResponseCookie.from(cookieName, value)
                .httpOnly(true)
                .secure(cookieSecure)
                .sameSite(cookieSameSite)
                .path("/")
                .maxAge(maxAgeSeconds)
                .build();
    }

    private static String resolveSameSite(boolean cookieSecure, String configuredSameSite) {
        if (configuredSameSite != null && !configuredSameSite.isBlank()) {
            return configuredSameSite.trim();
        }
        return cookieSecure ? "None" : "Lax";
    }
}
