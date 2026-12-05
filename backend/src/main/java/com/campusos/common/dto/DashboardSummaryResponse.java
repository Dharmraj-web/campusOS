package com.campusos.common.dto;

/**
 * Aggregated metrics for the CampusOS dashboard overview.
 */
public record DashboardSummaryResponse(
        long approvedResourcesCount,
        long pendingResourcesCount,
        long myResourcesCount,
        long totalEventsCount,
        Long totalFacultyCount
) {
}
