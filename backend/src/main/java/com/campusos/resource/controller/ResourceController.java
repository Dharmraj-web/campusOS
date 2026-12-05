package com.campusos.resource.controller;

import com.campusos.resource.dto.CreateResourceRequest;
import com.campusos.resource.dto.ResourceResponse;
import com.campusos.resource.entity.ResourceStatus;
import com.campusos.resource.entity.ResourceType;
import com.campusos.resource.service.ResourceService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * REST endpoints for sharing, browsing, moderating, and deleting academic resources.
 */
@RestController
@RequestMapping("/api/v1/resources")
public class ResourceController {

    private final ResourceService resourceService;

    public ResourceController(ResourceService resourceService) {
        this.resourceService = resourceService;
    }

    @GetMapping
    public ResponseEntity<List<ResourceResponse>> getApprovedResources(
            @RequestParam(required = false) Long departmentId,
            @RequestParam(required = false) Integer semester,
            @RequestParam(required = false) ResourceType type
    ) {
        return ResponseEntity.ok(
                resourceService.getApprovedResources(departmentId, semester, type)
        );
    }

    @GetMapping("/mine")
    public ResponseEntity<List<ResourceResponse>> getMyResources(Authentication authentication) {
        return ResponseEntity.ok(resourceService.getMyResources(authentication.getName()));
    }

    @GetMapping("/pending")
    @PreAuthorize("hasAnyRole('FACULTY', 'ADMIN')")
    public ResponseEntity<List<ResourceResponse>> getPendingResources() {
        return ResponseEntity.ok(resourceService.getPendingResources());
    }

    @PostMapping
    public ResponseEntity<ResourceResponse> createResource(
            @Valid @RequestBody CreateResourceRequest request,
            Authentication authentication
    ) {
        ResourceResponse created = resourceService.createResource(
                request,
                authentication.getName()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PatchMapping("/{id}/approve")
    @PreAuthorize("hasAnyRole('FACULTY', 'ADMIN')")
    public ResponseEntity<ResourceResponse> approveResource(
            @PathVariable Long id,
            Authentication authentication
    ) {
        return ResponseEntity.ok(
                resourceService.reviewResource(id, ResourceStatus.APPROVED, authentication.getName())
        );
    }

    @PatchMapping("/{id}/reject")
    @PreAuthorize("hasAnyRole('FACULTY', 'ADMIN')")
    public ResponseEntity<ResourceResponse> rejectResource(
            @PathVariable Long id,
            Authentication authentication
    ) {
        return ResponseEntity.ok(
                resourceService.reviewResource(id, ResourceStatus.REJECTED, authentication.getName())
        );
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteResource(
            @PathVariable Long id,
            Authentication authentication
    ) {
        resourceService.deleteResource(id, authentication.getName());
        return ResponseEntity.noContent().build();
    }
}
