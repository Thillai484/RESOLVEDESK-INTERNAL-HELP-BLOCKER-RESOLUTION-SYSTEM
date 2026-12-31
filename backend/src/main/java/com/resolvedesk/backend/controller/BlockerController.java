package com.resolvedesk.backend.controller;

import com.resolvedesk.backend.model.dto.CreateBlockerDto;
import com.resolvedesk.backend.model.entity.BlockerImpact;
import com.resolvedesk.backend.model.enums.BlockerStatus;
import com.resolvedesk.backend.security.CurrentUser;
import com.resolvedesk.backend.service.BlockerService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/blockers")
@org.springframework.security.access.prepost.PreAuthorize("hasAnyRole('ADMIN','EMPLOYEE','SUPPORT_AGENT','MANAGER')")
public class BlockerController {

    private final BlockerService blockerService;

    public BlockerController(BlockerService blockerService) {
        this.blockerService = blockerService;
    }

    @PostMapping
    @org.springframework.security.access.prepost.PreAuthorize("hasRole('EMPLOYEE')")
    public ResponseEntity<BlockerImpact> create(@Valid @RequestBody CreateBlockerDto dto) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(blockerService.create(CurrentUser.get(), dto));
    }

    @GetMapping
    public ResponseEntity<Page<BlockerImpact>> list(
            @RequestParam(defaultValue = "0")  int page,
            @RequestParam(defaultValue = "20") int size) {
        var pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        return ResponseEntity.ok(blockerService.getAllFor(CurrentUser.get(), pageable));
    }

    @GetMapping("/{id}")
    public ResponseEntity<BlockerImpact> getById(@PathVariable UUID id) {
        return ResponseEntity.ok(blockerService.getByIdForCompany(id, CurrentUser.get().getCompany(), CurrentUser.get()));
    }

    @PatchMapping("/{id}/status")
    @org.springframework.security.access.prepost.PreAuthorize("hasAnyRole('MANAGER','SUPPORT_AGENT')")
    public ResponseEntity<BlockerImpact> updateStatus(@PathVariable UUID id,
                                                       @RequestBody Map<String, Object> body) {
        BlockerStatus status;
        try {
            status = BlockerStatus.valueOf(String.valueOf(body.get("status")));
        } catch (IllegalArgumentException | NullPointerException e) {
            throw new com.resolvedesk.backend.exception.BadRequestException(
                    "Invalid blocker status. Allowed: ACTIVE, MITIGATED, RESOLVED, ESCALATED");
        }
        java.math.BigDecimal resolutionAmount = null;
        Object rawAmt = body.get("resolutionAmount");
        if (rawAmt != null && !rawAmt.toString().isBlank()) {
            try {
                resolutionAmount = new java.math.BigDecimal(rawAmt.toString().trim());
            } catch (NumberFormatException ex) {
                throw new com.resolvedesk.backend.exception.BadRequestException(
                        "Invalid resolution amount");
            }
            if (resolutionAmount.compareTo(java.math.BigDecimal.ZERO) < 0) {
                throw new com.resolvedesk.backend.exception.BadRequestException(
                        "Resolution amount cannot be negative");
            }
        }
        return ResponseEntity.ok(blockerService.updateStatus(id, status, CurrentUser.get(), resolutionAmount));
    }

    @GetMapping("/impact-analysis")
    public ResponseEntity<Map<String, Object>> impactAnalysis() {
        return ResponseEntity.ok(blockerService.getImpactAnalysis(CurrentUser.get().getCompany()));
    }
}
