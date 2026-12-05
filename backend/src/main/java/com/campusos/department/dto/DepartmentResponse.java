package com.campusos.department.dto;

/**
 * Public summary representation of an academic department.
 */
public record DepartmentResponse(
        Long id,
        String name,
        String code
) {
}
