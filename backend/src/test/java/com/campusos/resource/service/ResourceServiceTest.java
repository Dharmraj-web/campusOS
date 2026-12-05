package com.campusos.resource.service;

import com.campusos.auth.entity.Role;
import com.campusos.auth.entity.User;
import com.campusos.auth.repository.UserRepository;
import com.campusos.department.entity.Department;
import com.campusos.department.repository.DepartmentRepository;
import com.campusos.resource.dto.CreateResourceRequest;
import com.campusos.resource.dto.ResourceResponse;
import com.campusos.resource.entity.AcademicResource;
import com.campusos.resource.entity.ResourceStatus;
import com.campusos.resource.entity.ResourceType;
import com.campusos.resource.repository.AcademicResourceRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Instant;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ResourceServiceTest {

    @Mock
    private AcademicResourceRepository resourceRepository;

    @Mock
    private DepartmentRepository departmentRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private ResourceService resourceService;

    private Department department;
    private CreateResourceRequest request;

    @BeforeEach
    void setUp() {
        department = new Department("Computer Engineering", "COMP");
        ReflectionTestUtils.setField(department, "id", 1L);

        request = new CreateResourceRequest(
                "DBMS Normalization Notes",
                "Covers 1NF through BCNF",
                ResourceType.NOTES,
                "https://example.com/dbms-notes",
                "Database Management Systems",
                4,
                1L
        );
    }

    @Test
    void createResource_shouldAutoApproveForFaculty() {
        User faculty = buildUser(10L, "Dr. Meera", "faculty@campusos.edu", Role.FACULTY);
        mockCreateDependencies(faculty);

        ResourceResponse response = resourceService.createResource(request, faculty.getEmail());

        ArgumentCaptor<AcademicResource> captor = ArgumentCaptor.forClass(AcademicResource.class);
        verify(resourceRepository).save(captor.capture());

        AcademicResource saved = captor.getValue();
        assertEquals(ResourceStatus.APPROVED, saved.getStatus());
        assertEquals(faculty, saved.getReviewedBy());
        assertEquals("APPROVED", response.status());
        assertEquals("Dr. Meera", response.reviewedByName());
    }

    @Test
    void createResource_shouldAutoApproveForAdmin() {
        User admin = buildUser(1L, "CampusOS Admin", "admin@campusos.edu", Role.ADMIN);
        mockCreateDependencies(admin);

        ResourceResponse response = resourceService.createResource(request, admin.getEmail());

        assertEquals("APPROVED", response.status());
        assertEquals("CampusOS Admin", response.reviewedByName());
    }

    @Test
    void createResource_shouldSetPendingForStudent() {
        User student = buildUser(20L, "Riya Patel", "student@campusos.edu", Role.STUDENT);
        mockCreateDependencies(student);

        ResourceResponse response = resourceService.createResource(request, student.getEmail());

        ArgumentCaptor<AcademicResource> captor = ArgumentCaptor.forClass(AcademicResource.class);
        verify(resourceRepository).save(captor.capture());

        AcademicResource saved = captor.getValue();
        assertEquals(ResourceStatus.PENDING, saved.getStatus());
        assertNull(saved.getReviewedBy());
        assertEquals("PENDING", response.status());
        assertNull(response.reviewedByName());
    }

    @Test
    void deleteResource_shouldThrowAccessDeniedWhenCallerIsNotOwnerOrAdmin() {
        User owner = buildUser(20L, "Owner Student", "owner@campusos.edu", Role.STUDENT);
        User otherStudent = buildUser(21L, "Other Student", "other@campusos.edu", Role.STUDENT);
        AcademicResource resource = buildResource(100L, owner);

        when(resourceRepository.findById(100L)).thenReturn(Optional.of(resource));
        when(userRepository.findByEmail("other@campusos.edu")).thenReturn(Optional.of(otherStudent));

        assertThrows(
                AccessDeniedException.class,
                () -> resourceService.deleteResource(100L, "other@campusos.edu")
        );
        verify(resourceRepository, never()).delete(any(AcademicResource.class));
    }

    @Test
    void deleteResource_shouldAllowOwnerOrAdmin() {
        User owner = buildUser(20L, "Owner Student", "owner@campusos.edu", Role.STUDENT);
        User admin = buildUser(1L, "CampusOS Admin", "admin@campusos.edu", Role.ADMIN);
        AcademicResource resource = buildResource(100L, owner);

        when(resourceRepository.findById(100L)).thenReturn(Optional.of(resource));
        when(userRepository.findByEmail("owner@campusos.edu")).thenReturn(Optional.of(owner));
        when(userRepository.findByEmail("admin@campusos.edu")).thenReturn(Optional.of(admin));

        resourceService.deleteResource(100L, "owner@campusos.edu");
        resourceService.deleteResource(100L, "admin@campusos.edu");

        verify(resourceRepository, org.mockito.Mockito.times(2)).delete(resource);
    }

    private void mockCreateDependencies(User uploader) {
        when(userRepository.findByEmail(uploader.getEmail())).thenReturn(Optional.of(uploader));
        when(departmentRepository.findById(1L)).thenReturn(Optional.of(department));
        when(resourceRepository.save(any(AcademicResource.class))).thenAnswer(invocation -> {
            AcademicResource entity = invocation.getArgument(0);
            ReflectionTestUtils.setField(entity, "id", 55L);
            ReflectionTestUtils.setField(entity, "createdAt", Instant.now());
            return entity;
        });
    }

    private User buildUser(Long id, String fullName, String email, Role role) {
        User user = new User();
        ReflectionTestUtils.setField(user, "id", id);
        user.setFullName(fullName);
        user.setEmail(email);
        user.setRole(role);
        user.setDepartment(department);
        user.setActive(true);
        return user;
    }

    private AcademicResource buildResource(Long id, User owner) {
        AcademicResource resource = new AcademicResource();
        ReflectionTestUtils.setField(resource, "id", id);
        resource.setTitle("Sample Resource");
        resource.setResourceType(ResourceType.NOTES);
        resource.setResourceUrl("https://example.com");
        resource.setSubject("OS");
        resource.setSemester(4);
        resource.setDepartment(department);
        resource.setUploadedBy(owner);
        resource.setStatus(ResourceStatus.PENDING);
        return resource;
    }
}
