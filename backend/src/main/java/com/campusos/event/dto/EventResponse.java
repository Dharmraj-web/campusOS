package com.campusos.event.dto;

import java.time.Instant;

/**
 * Response representation of a campus event or notice.
 */
public record EventResponse(
        Long id,
        String title,
        String description,
        String category,
        Instant eventDate,
        String location,
        Long departmentId,
        String departmentName,
        Long createdById,
        String createdByName,
        String createdByRole,
        Instant createdAt
) {
}
