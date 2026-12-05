package com.campusos.config;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.filter.CorsFilter;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class SecurityConfigTest {

    @Test
    void corsConfigurationSource_shouldAllowVercelLocalhostAndPreviewPatternsWithCredentials() {
        SecurityConfig config = new SecurityConfig(null, null, "https://campus-os-tawny.vercel.app");
        CorsConfigurationSource source = config.corsConfigurationSource();

        MockHttpServletRequest request = new MockHttpServletRequest("OPTIONS", "/api/v1/auth/login");
        CorsConfiguration cors = source.getCorsConfiguration(request);

        assertNotNull(cors);
        assertEquals(
                List.of("https://campus-os-tawny.vercel.app", "http://localhost:5173", "https://*.vercel.app"),
                cors.getAllowedOriginPatterns()
        );
        assertEquals(
                List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"),
                cors.getAllowedMethods()
        );
        assertEquals(List.of("*"), cors.getAllowedHeaders());
        assertEquals(Boolean.TRUE, cors.getAllowCredentials());
    }

    @Test
    void corsFilter_shouldSetAccessControlHeadersOnDepartmentsAndAuthMe() throws Exception {
        SecurityConfig config = new SecurityConfig(null, null, "https://campus-os-tawny.vercel.app");
        CorsFilter corsFilter = new CorsFilter(config.corsConfigurationSource());

        for (String path : List.of("/api/v1/departments", "/api/v1/auth/me")) {
            MockHttpServletRequest request = new MockHttpServletRequest("GET", path);
            request.addHeader("Origin", "https://campus-os-tawny.vercel.app");
            MockHttpServletResponse response = new MockHttpServletResponse();

            corsFilter.doFilter(request, response, new MockFilterChain());

            assertEquals(
                    "https://campus-os-tawny.vercel.app",
                    response.getHeader("Access-Control-Allow-Origin")
            );
            assertEquals("true", response.getHeader("Access-Control-Allow-Credentials"));
        }
    }

    @Test
    void corsConfigurationSource_shouldTrimTrailingSlashesAndIncludeCustomOrigins() {
        SecurityConfig config = new SecurityConfig(
                null,
                null,
                " https://custom.example.com/ , https://campus-os-tawny.vercel.app/ "
        );
        CorsConfigurationSource source = config.corsConfigurationSource();

        CorsConfiguration cors = source.getCorsConfiguration(new MockHttpServletRequest("GET", "/api/v1/departments"));

        assertNotNull(cors);
        assertTrue(cors.getAllowedOriginPatterns().containsAll(List.of(
                "https://campus-os-tawny.vercel.app",
                "http://localhost:5173",
                "https://*.vercel.app",
                "https://custom.example.com"
        )));
    }
}
