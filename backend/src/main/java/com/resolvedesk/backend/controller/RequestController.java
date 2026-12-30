package com.resolvedesk.backend.controller;

import com.resolvedesk.backend.model.dto.*;
import com.resolvedesk.backend.model.entity.Request;
import com.resolvedesk.backend.model.entity.RequestComment;
import com.resolvedesk.backend.model.entity.RequestHistory;
import com.resolvedesk.backend.model.enums.Priority;
import com.resolvedesk.backend.model.enums.RequestStatus;
import com.resolvedesk.backend.security.CurrentUser;
import com.resolvedesk.backend.service.RequestService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/requests")
public class RequestController {

    private final RequestService requestService;

    public RequestController(RequestService requestService) {
        this.requestService = requestService;
    }

    @PostMapping
    public ResponseEntity<Request> create(@Valid @RequestBody CreateRequestDto dto) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(requestService.create(CurrentUser.get(), dto));
    }

    @GetMapping
    public ResponseEntity<Page<Request>> list(
            @RequestParam(defaultValue = "0")  int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) RequestStatus status,
            @RequestParam(required = false) Priority priority,
            @RequestParam(required = false) UUID departmentId,
            @RequestParam(required = false) String search) {

        var profile  = CurrentUser.get();
        var pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        Page<Request> result;

        if (search != null && !search.isBlank()) {
            result = requestService.search(profile.getCompany(), search, pageable);
        } else if (status != null || priority != null || departmentId != null) {
            result = requestService.filter(profile.getCompany(), status, priority, departmentId, pageable);
        } else {
            result = switch (profile.getRole()) {
                case EMPLOYEE      -> requestService.getForEmployee(profile, pageable);
                case SUPPORT_AGENT -> requestService.getForAgent(profile, pageable);
                default            -> requestService.getAll(profile.getCompany(), pageable);
            };
        }
        return ResponseEntity.ok(result);
    }

    @GetMapping("/{id}")
    public ResponseEntity<Request> getById(@PathVariable UUID id) {
        return ResponseEntity.ok(requestService.getById(id));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<Request> updateStatus(@PathVariable UUID id,
                                                 @Valid @RequestBody UpdateRequestStatusDto dto) {
        return ResponseEntity.ok(requestService.updateStatus(id, CurrentUser.get(), dto));
    }

    @PatchMapping("/{id}/assign")
    public ResponseEntity<Request> assign(@PathVariable UUID id,
                                          @Valid @RequestBody AssignRequestDto dto) {
        return ResponseEntity.ok(requestService.assign(id, CurrentUser.get(), dto));
    }

    @PostMapping("/{id}/comments")
    public ResponseEntity<RequestComment> addComment(@PathVariable UUID id,
                                                      @Valid @RequestBody AddCommentDto dto) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(requestService.addComment(id, CurrentUser.get(), dto));
    }

    @GetMapping("/{id}/comments")
    public ResponseEntity<List<RequestComment>> getComments(@PathVariable UUID id) {
        return ResponseEntity.ok(requestService.getComments(id, CurrentUser.get()));
    }

    @GetMapping("/{id}/timeline")
    public ResponseEntity<List<RequestHistory>> getTimeline(@PathVariable UUID id) {
        return ResponseEntity.ok(requestService.getTimeline(id));
    }
}
