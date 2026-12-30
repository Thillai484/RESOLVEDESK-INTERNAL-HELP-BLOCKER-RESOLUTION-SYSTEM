package com.resolvedesk.backend.controller;

import com.resolvedesk.backend.model.entity.RequestCategory;
import com.resolvedesk.backend.repository.RequestCategoryRepository;
import com.resolvedesk.backend.security.CurrentUser;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/categories")
public class CategoryController {

    private final RequestCategoryRepository categoryRepository;

    public CategoryController(RequestCategoryRepository categoryRepository) {
        this.categoryRepository = categoryRepository;
    }

    @GetMapping
    public ResponseEntity<List<RequestCategory>> list() {
        return ResponseEntity.ok(
            categoryRepository.findByCompanyAndIsActive(CurrentUser.get().getCompany(), true)
        );
    }
}
