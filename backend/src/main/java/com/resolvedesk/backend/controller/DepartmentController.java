package com.resolvedesk.backend.controller;

import com.resolvedesk.backend.model.entity.Department;
import com.resolvedesk.backend.security.CurrentUser;
import com.resolvedesk.backend.service.DepartmentService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/departments")
public class DepartmentController {

    private final DepartmentService departmentService;

    public DepartmentController(DepartmentService departmentService) {
        this.departmentService = departmentService;
    }

    // Public endpoint (authenticated users) to list active departments
    @GetMapping
    public ResponseEntity<List<Department>> listActive() {
        return ResponseEntity.ok(departmentService.getAllActive(CurrentUser.get().getCompany()));
    }
}
