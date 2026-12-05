package com.campusos.resource.dto;

import com.campusos.resource.entity.ResourceType;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

/**
 * Request payload for submitting a new academic resource.
 */
public record CreateResourceRequest(
        @NotBlank(message = "Title is required")
        String title,

        String description,

        @NotNull(message = "Resource type is required")
        ResourceType resourceType,

        @NotBlank(message = "Resource URL is required")
        String resourceUrl,

        @NotBlank(message = "Subject is required")
        String subject,

        @NotNull(message = "Semester is required")
        @Min(value = 1, message = "Semester must be between 1 and 8")
        @Max(value = 8, message = "Semester must be between 1 and 8")
        Integer semester,

        @NotNull(message = "Department ID is required")
        Long departmentId
) {
}
