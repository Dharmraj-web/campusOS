package com.campusos.resource.dto;

import java.time.Instant;

/**
 * Public/authenticated view of an academic resource.
 */
public record ResourceResponse(
        Long id,
        String title,
        String description,
        String resourceType,
        String resourceUrl,
        String subject,
        Integer semester,
        Long departmentId,
        String departmentName,
        Long uploadedById,
        String uploadedByName,
        String uploadedByRole,
        String status,
        String reviewedByName,
        Instant createdAt
) {
}
