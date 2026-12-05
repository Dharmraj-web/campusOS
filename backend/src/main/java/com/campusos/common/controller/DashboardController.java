package com.campusos.common.controller;

import com.campusos.auth.entity.Role;
import com.campusos.auth.entity.User;
import com.campusos.auth.repository.UserRepository;
import com.campusos.common.dto.DashboardSummaryResponse;
import com.campusos.common.exception.ResourceNotFoundException;
import com.campusos.event.repository.CampusEventRepository;
import com.campusos.resource.entity.ResourceStatus;
import com.campusos.resource.repository.AcademicResourceRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Locale;

/**
 * Provides role-aware dashboard summary metrics for authenticated users.
 */
@RestController
@RequestMapping("/api/v1/dashboard")
public class DashboardController {

    private final AcademicResourceRepository resourceRepository;
    private final CampusEventRepository eventRepository;
    private final UserRepository userRepository;

    public DashboardController(
            AcademicResourceRepository resourceRepository,
            CampusEventRepository eventRepository,
            UserRepository userRepository
    ) {
        this.resourceRepository = resourceRepository;
        this.eventRepository = eventRepository;
        this.userRepository = userRepository;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public ResponseEntity<DashboardSummaryResponse> getSummary(Authentication authentication) {
        String normalizedEmail = authentication.getName().trim().toLowerCase(Locale.ROOT);
        User currentUser = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "User not found with email: " + normalizedEmail
                ));

        long approvedResourcesCount = resourceRepository.countByStatus(ResourceStatus.APPROVED);
        long pendingResourcesCount = resourceRepository.countByStatus(ResourceStatus.PENDING);
        long myResourcesCount = resourceRepository.countByUploadedById(currentUser.getId());
        long totalEventsCount = eventRepository.count();

        boolean isAdmin = currentUser.getRole() == Role.ADMIN
                || authentication.getAuthorities().stream()
                        .anyMatch(auth -> "ROLE_ADMIN".equals(auth.getAuthority()));
        Long totalFacultyCount = isAdmin ? userRepository.countByRole(Role.FACULTY) : null;

        return ResponseEntity.ok(new DashboardSummaryResponse(
                approvedResourcesCount,
                pendingResourcesCount,
                myResourcesCount,
                totalEventsCount,
                totalFacultyCount
        ));
    }
}
