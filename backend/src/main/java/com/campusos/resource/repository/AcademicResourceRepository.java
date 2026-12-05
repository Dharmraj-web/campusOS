package com.campusos.resource.repository;

import com.campusos.resource.entity.AcademicResource;
import com.campusos.resource.entity.ResourceStatus;
import com.campusos.resource.entity.ResourceType;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.ArrayList;
import java.util.List;

public interface AcademicResourceRepository
        extends JpaRepository<AcademicResource, Long>, JpaSpecificationExecutor<AcademicResource> {

    @Override
    @EntityGraph(attributePaths = {"department", "uploadedBy", "reviewedBy"})
    List<AcademicResource> findAll(Specification<AcademicResource> spec, Sort sort);

    @EntityGraph(attributePaths = {"department", "uploadedBy", "reviewedBy"})
    List<AcademicResource> findByStatusOrderByCreatedAtAsc(ResourceStatus status);

    @EntityGraph(attributePaths = {"department", "uploadedBy", "reviewedBy"})
    List<AcademicResource> findByUploadedByIdOrderByCreatedAtDesc(Long uploadedById);

    long countByStatus(ResourceStatus status);

    long countByUploadedById(Long uploadedById);

    default List<AcademicResource> findApprovedFiltered(
            Long departmentId,
            Integer semester,
            ResourceType resourceType
    ) {
        Specification<AcademicResource> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("status"), ResourceStatus.APPROVED));
            if (departmentId != null) {
                predicates.add(cb.equal(root.get("department").get("id"), departmentId));
            }
            if (semester != null) {
                predicates.add(cb.equal(root.get("semester"), semester));
            }
            if (resourceType != null) {
                predicates.add(cb.equal(root.get("resourceType"), resourceType));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };

        return findAll(spec, Sort.by(Sort.Direction.DESC, "createdAt"));
    }
}
