package com.campusos.event.repository;

import com.campusos.event.entity.CampusEvent;
import com.campusos.event.entity.EventCategory;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.ArrayList;
import java.util.List;

public interface CampusEventRepository
        extends JpaRepository<CampusEvent, Long>, JpaSpecificationExecutor<CampusEvent> {

    @Override
    @EntityGraph(attributePaths = {"department", "createdBy"})
    List<CampusEvent> findAll(Specification<CampusEvent> spec, Sort sort);

    default List<CampusEvent> findFiltered(EventCategory category, Long departmentId) {
        Specification<CampusEvent> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (category != null) {
                predicates.add(cb.equal(root.get("category"), category));
            }
            if (departmentId != null) {
                predicates.add(cb.equal(root.get("department").get("id"), departmentId));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };

        return findAll(spec, Sort.by(Sort.Direction.DESC, "createdAt"));
    }
}
