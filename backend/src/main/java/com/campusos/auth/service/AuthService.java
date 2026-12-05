package com.campusos.auth.service;

import com.campusos.auth.dto.CreateFacultyRequest;
import com.campusos.auth.dto.LoginRequest;
import com.campusos.auth.dto.RegisterRequest;
import com.campusos.auth.dto.UserResponse;
import com.campusos.auth.entity.Role;
import com.campusos.auth.entity.User;
import com.campusos.auth.repository.UserRepository;
import com.campusos.auth.security.JwtService;
import com.campusos.common.exception.DuplicateResourceException;
import com.campusos.common.exception.ResourceNotFoundException;
import com.campusos.department.entity.Department;
import com.campusos.department.repository.DepartmentRepository;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;

/**
 * Handles user registration, authentication, profile lookup, and faculty provisioning.
 */
@Service
public class AuthService {

    private final UserRepository userRepository;
    private final DepartmentRepository departmentRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;

    public AuthService(
            UserRepository userRepository,
            DepartmentRepository departmentRepository,
            PasswordEncoder passwordEncoder,
            AuthenticationManager authenticationManager,
            JwtService jwtService
    ) {
        this.userRepository = userRepository;
        this.departmentRepository = departmentRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
    }

    public record AuthResult(String token, UserResponse user) {
    }

    @Transactional
    public UserResponse registerStudent(RegisterRequest request) {
        User savedUser = createUser(
                request.fullName(),
                request.email(),
                request.password(),
                request.departmentId(),
                Role.STUDENT
        );
        return toUserResponse(savedUser);
    }

    @Transactional(readOnly = true)
    public AuthResult login(LoginRequest request) {
        String normalizedEmail = normalizeEmail(request.email());
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(normalizedEmail, request.password())
        );

        User user = findUserByEmailOrThrow(normalizedEmail);
        String token = jwtService.generateToken(user);
        return new AuthResult(token, toUserResponse(user));
    }

    @Transactional(readOnly = true)
    public UserResponse getCurrentUser(String email) {
        User user = findUserByEmailOrThrow(normalizeEmail(email));
        return toUserResponse(user);
    }

    @Transactional
    public UserResponse createFaculty(CreateFacultyRequest request) {
        User savedUser = createUser(
                request.fullName(),
                request.email(),
                request.password(),
                request.departmentId(),
                Role.FACULTY
        );
        return toUserResponse(savedUser);
    }

    @Transactional(readOnly = true)
    public String generateTokenForEmail(String email) {
        User user = findUserByEmailOrThrow(normalizeEmail(email));
        return jwtService.generateToken(user);
    }

    @Transactional(readOnly = true)
    public List<UserResponse> getUsersByRole(Role role) {
        if (role == null) {
            return getAllUsers();
        }
        return userRepository.findByRoleOrderByCreatedAtDesc(role).stream()
                .map(this::toUserResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<UserResponse> getAllUsers() {
        return userRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(this::toUserResponse)
                .toList();
    }

    private User createUser(
            String fullName,
            String email,
            String rawPassword,
            Long departmentId,
            Role role
    ) {
        String normalizedEmail = normalizeEmail(email);
        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new DuplicateResourceException("An account with email " + normalizedEmail + " already exists");
        }

        Department department = departmentRepository.findById(departmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Department not found with id: " + departmentId));

        User user = new User();
        user.setFullName(fullName.trim());
        user.setEmail(normalizedEmail);
        user.setPasswordHash(passwordEncoder.encode(rawPassword));
        user.setRole(role);
        user.setDepartment(department);
        user.setActive(true);

        return userRepository.save(user);
    }

    private User findUserByEmailOrThrow(String normalizedEmail) {
        return userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with email: " + normalizedEmail));
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private UserResponse toUserResponse(User user) {
        Department department = user.getDepartment();
        return new UserResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole().name(),
                department != null ? department.getId() : null,
                department != null ? department.getName() : null,
                user.isActive()
        );
    }
}
