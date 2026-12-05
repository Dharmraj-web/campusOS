package com.campusos.auth.dto;

/**
 * Safe user representation exposed by authentication endpoints (excludes password hash).
 */
public record UserResponse(
        Long id,
        String fullName,
        String email,
        String role,
        Long departmentId,
        String departmentName,
        boolean isActive
) {
}
