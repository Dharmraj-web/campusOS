package com.campusos.auth.security;

import org.junit.jupiter.api.Test;
import org.springframework.http.ResponseCookie;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class CookieUtilTest {

    @Test
    void createAuthCookie_shouldUseLaxWhenInsecureLocalDev() {
        CookieUtil util = new CookieUtil("campusos_token", false, "", 86_400_000L);
        ResponseCookie cookie = util.createAuthCookie("jwt-value");

        assertTrue(cookie.isHttpOnly());
        assertFalse(cookie.isSecure());
        assertEquals("Lax", cookie.getSameSite());
        assertEquals("/", cookie.getPath());
        assertEquals(86_400L, cookie.getMaxAge().getSeconds());
    }

    @Test
    void createAuthCookie_shouldUseSameSiteNoneWhenSecureProduction() {
        CookieUtil util = new CookieUtil("campusos_token", true, "", 86_400_000L);
        ResponseCookie cookie = util.createAuthCookie("jwt-value");

        assertTrue(cookie.isHttpOnly());
        assertTrue(cookie.isSecure());
        assertEquals("None", cookie.getSameSite());
        assertEquals("/", cookie.getPath());
        assertTrue(cookie.toString().contains("SameSite=None"));
        assertTrue(cookie.toString().contains("Secure"));
    }

    @Test
    void createAuthCookie_shouldRespectExplicitSameSiteOverride() {
        CookieUtil util = new CookieUtil("campusos_token", true, "Strict", 86_400_000L);
        ResponseCookie cookie = util.createAuthCookie("jwt-value");

        assertEquals("Strict", cookie.getSameSite());
    }
}
