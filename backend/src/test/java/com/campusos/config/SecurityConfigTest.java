package com.campusos.config;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class SecurityConfigTest {

    @Test
    void corsConfigurationSource_shouldAllowVercelAndLocalhostWithCredentials() {
        SecurityConfig config = new SecurityConfig(null, null, "https://campus-os-tawny.vercel.app");
        CorsConfigurationSource source = config.corsConfigurationSource();

        MockHttpServletRequest request = new MockHttpServletRequest("OPTIONS", "/api/v1/auth/login");
        CorsConfiguration cors = source.getCorsConfiguration(request);

        assertNotNull(cors);
        assertEquals(
                List.of("https://campus-os-tawny.vercel.app", "http://localhost:5173"),
                cors.getAllowedOrigins()
        );
        assertEquals(
                List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"),
                cors.getAllowedMethods()
        );
        assertEquals(List.of("*"), cors.getAllowedHeaders());
        assertEquals(Boolean.TRUE, cors.getAllowCredentials());
    }

    @Test
    void corsConfigurationSource_shouldTrimTrailingSlashesAndIncludeCustomOrigins() {
        SecurityConfig config = new SecurityConfig(
                null,
                null,
                " https://preview.vercel.app/ , https://campus-os-tawny.vercel.app/ "
        );
        CorsConfigurationSource source = config.corsConfigurationSource();

        CorsConfiguration cors = source.getCorsConfiguration(new MockHttpServletRequest("GET", "/api/v1/departments"));

        assertNotNull(cors);
        assertTrue(cors.getAllowedOrigins().containsAll(List.of(
                "https://preview.vercel.app",
                "https://campus-os-tawny.vercel.app",
                "http://localhost:5173"
        )));
    }
}
