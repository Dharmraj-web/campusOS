package com.campusos.auth.repository;

import com.campusos.auth.entity.Role;
import com.campusos.auth.entity.User;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    @EntityGraph(attributePaths = "department")
    List<User> findAllByOrderByCreatedAtDesc();

    @EntityGraph(attributePaths = "department")
    List<User> findByRoleOrderByCreatedAtDesc(Role role);

    long countByRole(Role role);
}
