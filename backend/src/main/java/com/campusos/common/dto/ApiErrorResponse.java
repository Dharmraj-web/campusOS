package com.campusos.common.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.time.Instant;
import java.util.Map;

/**
 * Standard error payload returned by {@code GlobalExceptionHandler}.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record ApiErrorResponse(
        int status,
        String error,
        String message,
        String path,
        Instant timestamp,
        Map<String, String> fieldErrors
) {
    public ApiErrorResponse(
            int status,
            String error,
            String message,
            String path,
            Instant timestamp
    ) {
        this(status, error, message, path, timestamp, null);
    }
}
