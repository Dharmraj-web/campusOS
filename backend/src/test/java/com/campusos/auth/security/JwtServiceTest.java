package com.campusos.auth.security;

import com.campusos.auth.entity.Role;
import com.campusos.auth.entity.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import javax.crypto.SecretKey;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class JwtServiceTest {

    private static final String TEST_SECRET =
            "Y2FtcHVzb3MtZGV2LXNlY3JldC1rZXktbXVzdC1iZS1hdC1sZWFzdC0zMi1ieXRlcy1sb25nIQ==";
    private static final String OTHER_SECRET =
            "YW5vdGhlci10ZXN0LXNlY3JldC1rZXktbXVzdC1iZS1hdC1sZWFzdC0zMi1ieXRlcyE=";

    private JwtService jwtService;
    private User testUser;

    @BeforeEach
    void setUp() {
        jwtService = new JwtService(TEST_SECRET, 3_600_000L);
        testUser = new User();
        ReflectionTestUtils.setField(testUser, "id", 42L);
        testUser.setFullName("Aarav Sharma");
        testUser.setEmail("aarav@campusos.edu");
        testUser.setRole(Role.STUDENT);
    }

    @Test
    void generateToken_shouldIncludeSubjectAndCustomClaims() {
        String token = jwtService.generateToken(testUser);

        assertNotNull(token);
        assertTrue(jwtService.isTokenValid(token));
        assertEquals("aarav@campusos.edu", jwtService.extractEmail(token));

        SecretKey key = Keys.hmacShaKeyFor(Decoders.BASE64.decode(TEST_SECRET));
        Claims claims = Jwts.parser()
                .verifyWith(key)
                .build()
                .parseSignedClaims(token)
                .getPayload();

        assertEquals(42L, claims.get("userId", Long.class));
        assertEquals("STUDENT", claims.get("role", String.class));
    }

    @Test
    void isTokenValid_shouldRejectExpiredToken() {
        JwtService expiredTokenService = new JwtService(TEST_SECRET, -1_000L);
        String expiredToken = expiredTokenService.generateToken(testUser);

        assertFalse(jwtService.isTokenValid(expiredToken));
    }

    @Test
    void isTokenValid_shouldRejectTamperedSignature() {
        String validToken = jwtService.generateToken(testUser);
        String[] parts = validToken.split("\\.");
        char lastChar = parts[2].charAt(parts[2].length() - 1);
        char flipped = lastChar == 'a' ? 'b' : 'a';
        String tamperedToken = parts[0] + "." + parts[1] + "."
                + parts[2].substring(0, parts[2].length() - 1) + flipped;

        assertFalse(jwtService.isTokenValid(tamperedToken));
    }

    @Test
    void isTokenValid_shouldRejectTokenSignedWithDifferentKeyAndMalformedInputs() {
        JwtService otherKeyService = new JwtService(OTHER_SECRET, 3_600_000L);
        String foreignToken = otherKeyService.generateToken(testUser);

        assertFalse(jwtService.isTokenValid(foreignToken));
        assertFalse(jwtService.isTokenValid(null));
        assertFalse(jwtService.isTokenValid("   "));
        assertFalse(jwtService.isTokenValid("not.a.jwt"));
    }
}
