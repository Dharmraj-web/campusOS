package com.campusos.event.dto;

import com.campusos.event.entity.EventCategory;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;

/**
 * Request payload for posting a campus event or notice.
 */
public record CreateEventRequest(
        @NotBlank(message = "Title is required")
        String title,

        @NotBlank(message = "Description is required")
        String description,

        @NotNull(message = "Category is required")
        EventCategory category,

        Instant eventDate,

        String location,

        Long departmentId
) {
}
