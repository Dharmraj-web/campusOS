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
    private final long expirationSeconds;

    public CookieUtil(
            @Value("${app.jwt.cookie-name}") String cookieName,
            @Value("${app.jwt.cookie-secure}") boolean cookieSecure,
            @Value("${app.jwt.expiration-ms}") long expirationMs
    ) {
        this.cookieName = cookieName;
        this.cookieSecure = cookieSecure;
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
                .sameSite("Lax")
                .path("/")
                .maxAge(maxAgeSeconds)
                .build();
    }
}
