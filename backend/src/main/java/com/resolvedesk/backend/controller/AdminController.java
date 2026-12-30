package com.resolvedesk.backend.controller;

import com.resolvedesk.backend.model.dto.*;
import com.resolvedesk.backend.model.entity.*;
import com.resolvedesk.backend.security.CurrentUser;
import com.resolvedesk.backend.service.*;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final InvitationService invitationService;
    private final DepartmentService departmentService;
    private final ProfileService profileService;
    private final AuditLogService auditLogService;

    public AdminController(InvitationService invitationService,
                           DepartmentService departmentService,
                           ProfileService profileService,
                           AuditLogService auditLogService) {
        this.invitationService = invitationService;
        this.departmentService = departmentService;
        this.profileService    = profileService;
        this.auditLogService   = auditLogService;
    }

    // ── Invitations ─────────────────────────────────────────────────────────
    @PostMapping("/invitations")
    public ResponseEntity<Invitation> invite(@Valid @RequestBody InviteEmployeeDto dto) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(invitationService.invite(CurrentUser.get().getCompany(), CurrentUser.get(), dto));
    }

    @GetMapping("/invitations")
    public ResponseEntity<Page<Invitation>> getInvitations(
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(invitationService.getAll(
                CurrentUser.get().getCompany(), PageRequest.of(page, size, Sort.by("createdAt").descending())));
    }

    @DeleteMapping("/invitations/{id}")
    public ResponseEntity<Void> revokeInvitation(@PathVariable UUID id) {
        invitationService.revoke(id);
        return ResponseEntity.noContent().build();
    }

    // ── Employees ────────────────────────────────────────────────────────────
    @GetMapping("/employees")
    public ResponseEntity<Page<Profile>> getEmployees(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String search) {
        return ResponseEntity.ok(profileService.getAll(
                CurrentUser.get().getCompany(), search,
                PageRequest.of(page, size, Sort.by("fullName").ascending())));
    }

    @PatchMapping("/employees/{id}")
    public ResponseEntity<Profile> updateEmployee(@PathVariable UUID id,
                                                   @RequestBody UpdateProfileDto dto) {
        return ResponseEntity.ok(profileService.update(id, dto));
    }

    @PatchMapping("/employees/{id}/toggle-active")
    public ResponseEntity<Profile> toggleActive(@PathVariable UUID id) {
        return ResponseEntity.ok(profileService.toggleActive(id));
    }

    // ── Departments ──────────────────────────────────────────────────────────
    @PostMapping("/departments")
    public ResponseEntity<Department> createDept(@Valid @RequestBody CreateDepartmentDto dto) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(departmentService.create(CurrentUser.get().getCompany(), dto));
    }

    @GetMapping("/departments")
    public ResponseEntity<List<Department>> getDepts() {
        return ResponseEntity.ok(departmentService.getAll(CurrentUser.get().getCompany()));
    }

    @PutMapping("/departments/{id}")
    public ResponseEntity<Department> updateDept(@PathVariable UUID id,
                                                  @Valid @RequestBody CreateDepartmentDto dto) {
        return ResponseEntity.ok(departmentService.update(id, dto));
    }

    @DeleteMapping("/departments/{id}")
    public ResponseEntity<Void> deactivateDept(@PathVariable UUID id) {
        departmentService.deactivate(id);
        return ResponseEntity.noContent().build();
    }

    // ── Audit Logs ───────────────────────────────────────────────────────────
    @GetMapping("/audit-logs")
    public ResponseEntity<Page<AuditLog>> getAuditLogs(
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "50") int size) {
        return ResponseEntity.ok(auditLogService.getAll(
                CurrentUser.get().getCompany(), PageRequest.of(page, size)));
    }
}
