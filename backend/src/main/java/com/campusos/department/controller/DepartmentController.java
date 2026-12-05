package com.campusos.department.controller;

import com.campusos.department.dto.DepartmentResponse;
import com.campusos.department.repository.DepartmentRepository;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Exposes read-only academic department endpoints.
 */
@RestController
@RequestMapping("/api/v1/departments")
public class DepartmentController {

    private final DepartmentRepository departmentRepository;

    public DepartmentController(DepartmentRepository departmentRepository) {
        this.departmentRepository = departmentRepository;
    }

    @GetMapping
    public ResponseEntity<List<DepartmentResponse>> getAllDepartments() {
        List<DepartmentResponse> departments = departmentRepository
                .findAll(Sort.by(Sort.Direction.ASC, "name"))
                .stream()
                .map(dept -> new DepartmentResponse(dept.getId(), dept.getName(), dept.getCode()))
                .toList();

        return ResponseEntity.ok(departments);
    }
}
