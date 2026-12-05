package com.campusos.config;

import com.campusos.auth.controller.AuthController;
import com.campusos.auth.dto.UserResponse;
import com.campusos.auth.entity.Role;
import com.campusos.auth.entity.User;
import com.campusos.auth.security.CookieUtil;
import com.campusos.auth.security.CustomUserDetailsService;
import com.campusos.auth.security.JwtAuthenticationFilter;
import com.campusos.auth.security.JwtService;
import com.campusos.auth.service.AuthService;
import com.campusos.common.exception.GlobalExceptionHandler;
import com.campusos.department.controller.DepartmentController;
import com.campusos.department.entity.Department;
import com.campusos.department.repository.DepartmentRepository;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpHeaders;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = {AuthController.class, DepartmentController.class})
@Import({
        SecurityConfig.class,
        JwtAuthenticationFilter.class,
        JwtService.class,
        CookieUtil.class,
        GlobalExceptionHandler.class
})
@TestPropertySource(properties = {
        "app.cors.allowed-origins=https://campus-os-tawny.vercel.app",
        "app.jwt.secret=Y2FtcHVzb3MtZGV2LXNlY3JldC1rZXktbXVzdC1iZS1hdC1sZWFzdC0zMi1ieXRlcy1sb25nIQ==",
        "app.jwt.expiration-ms=86400000",
        "app.jwt.cookie-name=campusos_token",
        "app.jwt.cookie-secure=true"
})
class CorsSecurityFilterChainTest {

    private static final String VERCEL_ORIGIN = "https://campus-os-tawny.vercel.app";
    private static final String LOCAL_ORIGIN = "http://localhost:5173";
    private static final String EVIL_ORIGIN = "https://evil.example.com";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private AuthService authService;

    @MockitoBean
    private CustomUserDetailsService userDetailsService;

    @MockitoBean
    private DepartmentRepository departmentRepository;

    @Test
    void preflightOptions_shouldSucceedWithoutAuthForAllowedProductionOrigin() throws Exception {
        mockMvc.perform(options("/api/v1/auth/me")
                        .header(HttpHeaders.ORIGIN, VERCEL_ORIGIN)
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "GET")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_HEADERS, "content-type"))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, VERCEL_ORIGIN))
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_CREDENTIALS, "true"));
    }

    @Test
    void preflightOptions_shouldRejectDisallowedOriginAndNotEmitAllowOrigin() throws Exception {
        mockMvc.perform(options("/api/v1/auth/me")
                        .header(HttpHeaders.ORIGIN, EVIL_ORIGIN)
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "GET"))
                .andExpect(status().isForbidden())
                .andExpect(header().doesNotExist(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN));
    }

    @Test
    void departments_shouldReturn200WithCorsHeadersForAllowedOriginsWithoutAuth() throws Exception {
        Department comp = new Department("Computer Engineering", "COMP");
        ReflectionTestUtils.setField(comp, "id", 1L);
        when(departmentRepository.findAll(any(Sort.class))).thenReturn(List.of(comp));

        for (String origin : List.of(VERCEL_ORIGIN, LOCAL_ORIGIN)) {
            mockMvc.perform(get("/api/v1/departments")
                            .header(HttpHeaders.ORIGIN, origin))
                    .andExpect(status().isOk())
                    .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, origin))
                    .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_CREDENTIALS, "true"))
                    .andExpect(jsonPath("$[0].code").value("COMP"));
        }
    }

    @Test
    void departments_shouldNotEmitAllowOriginForDisallowedOrigin() throws Exception {
        when(departmentRepository.findAll(any(Sort.class))).thenReturn(List.of());

        mockMvc.perform(get("/api/v1/departments")
                        .header(HttpHeaders.ORIGIN, EVIL_ORIGIN))
                .andExpect(status().isForbidden())
                .andExpect(header().doesNotExist(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN));
    }

    @Test
    void authMe_unauthenticatedShouldReturn401WithCorsHeadersForAllowedOrigin() throws Exception {
        mockMvc.perform(get("/api/v1/auth/me")
                        .header(HttpHeaders.ORIGIN, VERCEL_ORIGIN))
                .andExpect(status().isUnauthorized())
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, VERCEL_ORIGIN))
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_CREDENTIALS, "true"))
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void authMe_authenticatedWithJwtCookieShouldReturn200WithCorsHeaders() throws Exception {
        User user = new User();
        ReflectionTestUtils.setField(user, "id", 7L);
        user.setFullName("Aarav Sharma");
        user.setEmail("aarav@campusos.edu");
        user.setRole(Role.STUDENT);
        user.setActive(true);

        String token = jwtService.generateToken(user);

        when(userDetailsService.loadUserByUsername("aarav@campusos.edu")).thenReturn(
                org.springframework.security.core.userdetails.User.builder()
                        .username("aarav@campusos.edu")
                        .password("encoded")
                        .authorities(List.of(new SimpleGrantedAuthority("ROLE_STUDENT")))
                        .build()
        );
        when(authService.getCurrentUser("aarav@campusos.edu")).thenReturn(
                new UserResponse(7L, "Aarav Sharma", "aarav@campusos.edu", "STUDENT", 1L, "Computer Engineering", true)
        );

        mockMvc.perform(get("/api/v1/auth/me")
                        .header(HttpHeaders.ORIGIN, VERCEL_ORIGIN)
                        .cookie(new Cookie("campusos_token", token)))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, VERCEL_ORIGIN))
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_CREDENTIALS, "true"))
                .andExpect(jsonPath("$.email").value("aarav@campusos.edu"));
    }
}
