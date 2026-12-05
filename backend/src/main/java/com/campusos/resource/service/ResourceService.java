package com.campusos.resource.service;

import com.campusos.auth.entity.Role;
import com.campusos.auth.entity.User;
import com.campusos.auth.repository.UserRepository;
import com.campusos.common.exception.ResourceNotFoundException;
import com.campusos.department.entity.Department;
import com.campusos.department.repository.DepartmentRepository;
import com.campusos.resource.dto.CreateResourceRequest;
import com.campusos.resource.dto.ResourceResponse;
import com.campusos.resource.entity.AcademicResource;
import com.campusos.resource.entity.ResourceStatus;
import com.campusos.resource.entity.ResourceType;
import com.campusos.resource.repository.AcademicResourceRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;

/**
 * Business logic for academic resource submission, filtering, moderation, and deletion.
 */
@Service
public class ResourceService {

    private final AcademicResourceRepository resourceRepository;
    private final DepartmentRepository departmentRepository;
    private final UserRepository userRepository;

    public ResourceService(
            AcademicResourceRepository resourceRepository,
            DepartmentRepository departmentRepository,
            UserRepository userRepository
    ) {
        this.resourceRepository = resourceRepository;
        this.departmentRepository = departmentRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public ResourceResponse createResource(CreateResourceRequest request, String userEmail) {
        User uploader = findUserByEmailOrThrow(userEmail);
        Department department = departmentRepository.findById(request.departmentId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Department not found with id: " + request.departmentId()
                ));

        AcademicResource resource = new AcademicResource();
        resource.setTitle(request.title().trim());
        resource.setDescription(
                request.description() != null && !request.description().isBlank()
                        ? request.description().trim()
                        : null
        );
        resource.setResourceType(request.resourceType());
        resource.setResourceUrl(request.resourceUrl().trim());
        resource.setSubject(request.subject().trim());
        resource.setSemester(request.semester());
        resource.setDepartment(department);
        resource.setUploadedBy(uploader);

        if (uploader.getRole() == Role.FACULTY || uploader.getRole() == Role.ADMIN) {
            resource.setStatus(ResourceStatus.APPROVED);
            resource.setReviewedBy(uploader);
        } else {
            resource.setStatus(ResourceStatus.PENDING);
            resource.setReviewedBy(null);
        }

        AcademicResource saved = resourceRepository.save(resource);
        return toResourceResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<ResourceResponse> getApprovedResources(
            Long departmentId,
            Integer semester,
            ResourceType type
    ) {
        return resourceRepository.findApprovedFiltered(departmentId, semester, type).stream()
                .map(this::toResourceResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ResourceResponse> getPendingResources() {
        return resourceRepository.findByStatusOrderByCreatedAtAsc(ResourceStatus.PENDING).stream()
                .map(this::toResourceResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ResourceResponse> getMyResources(String userEmail) {
        User user = findUserByEmailOrThrow(userEmail);
        return resourceRepository.findByUploadedByIdOrderByCreatedAtDesc(user.getId()).stream()
                .map(this::toResourceResponse)
                .toList();
    }

    @Transactional
    public ResourceResponse reviewResource(
            Long resourceId,
            ResourceStatus decision,
            String reviewerEmail
    ) {
        if (decision != ResourceStatus.APPROVED && decision != ResourceStatus.REJECTED) {
            throw new IllegalArgumentException("Review decision must be APPROVED or REJECTED");
        }

        AcademicResource resource = findResourceByIdOrThrow(resourceId);
        User reviewer = findUserByEmailOrThrow(reviewerEmail);

        resource.setStatus(decision);
        resource.setReviewedBy(reviewer);

        AcademicResource saved = resourceRepository.save(resource);
        return toResourceResponse(saved);
    }

    @Transactional
    public void deleteResource(Long resourceId, String userEmail) {
        AcademicResource resource = findResourceByIdOrThrow(resourceId);
        User caller = findUserByEmailOrThrow(userEmail);

        boolean isAdmin = caller.getRole() == Role.ADMIN;
        boolean isOwner = resource.getUploadedBy().getId().equals(caller.getId());
        if (!isAdmin && !isOwner) {
            throw new AccessDeniedException("You do not have permission to delete this resource");
        }

        resourceRepository.delete(resource);
    }

    private AcademicResource findResourceByIdOrThrow(Long resourceId) {
        return resourceRepository.findById(resourceId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Academic resource not found with id: " + resourceId
                ));
    }

    private User findUserByEmailOrThrow(String email) {
        String normalizedEmail = email.trim().toLowerCase(Locale.ROOT);
        return userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "User not found with email: " + normalizedEmail
                ));
    }

    private ResourceResponse toResourceResponse(AcademicResource resource) {
        Department department = resource.getDepartment();
        User uploader = resource.getUploadedBy();
        User reviewer = resource.getReviewedBy();

        return new ResourceResponse(
                resource.getId(),
                resource.getTitle(),
                resource.getDescription(),
                resource.getResourceType().name(),
                resource.getResourceUrl(),
                resource.getSubject(),
                resource.getSemester(),
                department.getId(),
                department.getName(),
                uploader.getId(),
                uploader.getFullName(),
                uploader.getRole().name(),
                resource.getStatus().name(),
                reviewer != null ? reviewer.getFullName() : null,
                resource.getCreatedAt()
        );
    }
}
