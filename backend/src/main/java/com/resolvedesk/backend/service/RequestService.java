package com.resolvedesk.backend.service;

import com.resolvedesk.backend.exception.BadRequestException;
import com.resolvedesk.backend.exception.ResourceNotFoundException;
import com.resolvedesk.backend.model.dto.*;
import com.resolvedesk.backend.model.entity.*;
import com.resolvedesk.backend.model.enums.NotificationType;
import com.resolvedesk.backend.model.enums.Priority;
import com.resolvedesk.backend.model.enums.RequestStatus;
import com.resolvedesk.backend.repository.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.Year;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
public class RequestService {

    // Valid status transitions
    private static final java.util.Map<RequestStatus, Set<RequestStatus>> TRANSITIONS = java.util.Map.of(
        RequestStatus.NEW,                   Set.of(RequestStatus.ASSIGNED, RequestStatus.CANCELLED),
        RequestStatus.ASSIGNED,              Set.of(RequestStatus.IN_PROGRESS, RequestStatus.CANCELLED),
        RequestStatus.IN_PROGRESS,           Set.of(RequestStatus.WAITING_FOR_EMPLOYEE, RequestStatus.RESOLVED),
        RequestStatus.WAITING_FOR_EMPLOYEE,  Set.of(RequestStatus.IN_PROGRESS, RequestStatus.RESOLVED),
        RequestStatus.RESOLVED,              Set.of(RequestStatus.CLOSED, RequestStatus.REOPENED),
        RequestStatus.REOPENED,              Set.of(RequestStatus.ASSIGNED, RequestStatus.IN_PROGRESS),
        RequestStatus.CLOSED,                Set.of(RequestStatus.REOPENED),
        RequestStatus.CANCELLED,             Set.of()
    );

    private final RequestRepository requestRepository;
    private final DepartmentRepository departmentRepository;
    private final RequestCategoryRepository categoryRepository;
    private final RequestCommentRepository commentRepository;
    private final RequestHistoryRepository historyRepository;
    private final RequestAssignmentRepository assignmentRepository;
    private final ProfileRepository profileRepository;
    private final NotificationService notificationService;
    private final SlaPolicyRepository slaPolicyRepository;

    public RequestService(RequestRepository requestRepository,
                          DepartmentRepository departmentRepository,
                          RequestCategoryRepository categoryRepository,
                          RequestCommentRepository commentRepository,
                          RequestHistoryRepository historyRepository,
                          RequestAssignmentRepository assignmentRepository,
                          ProfileRepository profileRepository,
                          NotificationService notificationService,
                          SlaPolicyRepository slaPolicyRepository) {
        this.requestRepository = requestRepository;
        this.departmentRepository = departmentRepository;
        this.categoryRepository = categoryRepository;
        this.commentRepository = commentRepository;
        this.historyRepository = historyRepository;
        this.assignmentRepository = assignmentRepository;
        this.profileRepository = profileRepository;
        this.notificationService = notificationService;
        this.slaPolicyRepository = slaPolicyRepository;
    }

    @Transactional
    public Request create(Profile creator, CreateRequestDto dto) {
        Department dept = departmentRepository.findById(dto.departmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Department", dto.departmentId().toString()));

        RequestCategory category = null;
        if (dto.categoryId() != null) {
            category = categoryRepository.findById(dto.categoryId())
                    .orElseThrow(() -> new ResourceNotFoundException("Category", dto.categoryId().toString()));
        }

        String requestNumber = generateRequestNumber(creator.getCompany());
        LocalDateTime dueDate = calculateDueDate(creator.getCompany(), dto.priority());

        Request request = Request.builder()
                .company(creator.getCompany())
                .requestNumber(requestNumber)
                .title(dto.title())
                .description(dto.description())
                .department(dept)
                .category(category)
                .priority(dto.priority())
                .status(RequestStatus.NEW)
                .createdBy(creator)
                .dueDate(dueDate)
                .build();
        Request saved = requestRepository.save(request);

        logHistory(saved, creator, "status", null, RequestStatus.NEW.name(), "Request created");
        return saved;
    }

    @Transactional
    public Request updateStatus(UUID requestId, Profile actor, UpdateRequestStatusDto dto) {
        Request request = getById(requestId);
        RequestStatus current = request.getStatus();
        RequestStatus next = dto.status();

        // Skip ESCALATED_STATUS_PLACEHOLDER validation
        if (!isValidTransition(current, next)) {
            throw new BadRequestException("Invalid status transition: " + current + " → " + next);
        }

        String oldStatus = current.name();
        request.setStatus(next);

        if (next == RequestStatus.RESOLVED) request.setResolvedAt(LocalDateTime.now());
        if (next == RequestStatus.CLOSED)   request.setClosedAt(LocalDateTime.now());

        requestRepository.save(request);
        logHistory(request, actor, "status", oldStatus, next.name(),
                dto.comment() != null ? dto.comment() : "Status updated to " + next);

        // Add optional comment
        if (dto.comment() != null && !dto.comment().isBlank()) {
            addComment(requestId, actor, new AddCommentDto(dto.comment(), false, null));
        }

        // Notify creator
        notificationService.send(request.getCreatedBy(),
                NotificationType.STATUS_CHANGED,
                "Request " + request.getRequestNumber() + " updated",
                "Status changed to " + next.name(),
                request.getId(), "REQUEST");

        return request;
    }

    @Transactional
    public Request assign(UUID requestId, Profile assigner, AssignRequestDto dto) {
        Request request = getById(requestId);
        Profile agent = profileRepository.findById(dto.agentId())
                .orElseThrow(() -> new ResourceNotFoundException("Profile", dto.agentId().toString()));

        // Deactivate previous assignment
        List<RequestAssignment> prev = assignmentRepository.findByRequestAndIsCurrent(request, true);
        prev.forEach(a -> { a.setIsCurrent(false); assignmentRepository.save(a); });

        RequestAssignment assignment = RequestAssignment.builder()
                .request(request).assignedTo(agent).assignedBy(assigner)
                .notes(dto.notes()).isCurrent(true).build();
        assignmentRepository.save(assignment);

        String oldAgent = request.getAssignedTo() != null ? request.getAssignedTo().getFullName() : "Unassigned";
        request.setAssignedTo(agent);
        if (request.getStatus() == RequestStatus.NEW) request.setStatus(RequestStatus.ASSIGNED);
        requestRepository.save(request);

        logHistory(request, assigner, "assignedTo", oldAgent, agent.getFullName(), "Assigned to " + agent.getFullName());

        notificationService.send(agent, NotificationType.REQUEST_ASSIGNED,
                "New request assigned: " + request.getRequestNumber(),
                request.getTitle(), request.getId(), "REQUEST");

        return request;
    }

    @Transactional
    public RequestComment addComment(UUID requestId, Profile author, AddCommentDto dto) {
        Request request = getById(requestId);

        RequestComment parent = null;
        if (dto.parentCommentId() != null) {
            parent = commentRepository.findById(dto.parentCommentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Comment", dto.parentCommentId().toString()));
        }

        RequestComment comment = RequestComment.builder()
                .request(request).author(author)
                .content(dto.content()).isInternal(dto.isInternal())
                .parentComment(parent).build();
        RequestComment saved = commentRepository.save(comment);

        logHistory(request, author, "comment", null, "Comment added",
                dto.isInternal() ? "Internal note added" : "Comment added");

        if (!dto.isInternal() && !author.getId().equals(request.getCreatedBy().getId())) {
            notificationService.send(request.getCreatedBy(),
                    NotificationType.COMMENT_ADDED,
                    "New comment on " + request.getRequestNumber(),
                    author.getFullName() + " added a comment", request.getId(), "REQUEST");
        }

        return saved;
    }

    public Request getById(UUID id) {
        return requestRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Request", id.toString()));
    }

    public Page<Request> getForEmployee(Profile employee, Pageable pageable) {
        return requestRepository.findByCreatedBy(employee, pageable);
    }

    public Page<Request> getForAgent(Profile agent, Pageable pageable) {
        return requestRepository.findByAssignedTo(agent, pageable);
    }

    public Page<Request> getAll(Company company, Pageable pageable) {
        return requestRepository.findByCompany(company, pageable);
    }

    public Page<Request> filter(Company company, RequestStatus status, Priority priority, UUID deptId, Pageable pageable) {
        return requestRepository.filterByCompany(company, status, priority, deptId, pageable);
    }

    public Page<Request> search(Company company, String query, Pageable pageable) {
        return requestRepository.searchByCompany(company, query, pageable);
    }

    public List<RequestComment> getComments(UUID requestId, Profile viewer) {
        Request request = getById(requestId);
        // Employees cannot see internal notes
        boolean canSeeInternal = viewer.getRole().name().equals("SUPPORT_AGENT") ||
                viewer.getRole().name().equals("MANAGER") ||
                viewer.getRole().name().equals("ADMIN");
        return canSeeInternal
                ? commentRepository.findByRequestOrderByCreatedAtAsc(request)
                : commentRepository.findByRequestAndIsInternalOrderByCreatedAtAsc(request, false);
    }

    public List<RequestHistory> getTimeline(UUID requestId) {
        return historyRepository.findByRequestOrderByCreatedAtAsc(getById(requestId));
    }

    private boolean isValidTransition(RequestStatus from, RequestStatus to) {
        // Allow CLOSED → REOPENED and handle ESCALATED outside enum
        if (from == RequestStatus.IN_PROGRESS && to == RequestStatus.RESOLVED) return true;
        if (from == RequestStatus.IN_PROGRESS && to == RequestStatus.WAITING_FOR_EMPLOYEE) return true;
        Set<RequestStatus> allowed = TRANSITIONS.getOrDefault(from, Set.of());
        return allowed.contains(to);
    }

    private void logHistory(Request request, Profile actor, String field,
                             String oldVal, String newVal, String desc) {
        historyRepository.save(RequestHistory.builder()
                .request(request).changedBy(actor)
                .fieldName(field).oldValue(oldVal).newValue(newVal)
                .description(desc).build());
    }

    private String generateRequestNumber(Company company) {
        String year = String.valueOf(Year.now().getValue());
        String prefix = "RD-" + year + "-";
        List<Request> latest = requestRepository.findLatestByPrefix(
                prefix, org.springframework.data.domain.PageRequest.of(0, 1));
        int next = 1;
        if (!latest.isEmpty()) {
            String last = latest.get(0).getRequestNumber();
            next = Integer.parseInt(last.substring(last.lastIndexOf('-') + 1)) + 1;
        }
        return String.format("%s%04d", prefix, next);
    }

    private LocalDateTime calculateDueDate(Company company, Priority priority) {
        return slaPolicyRepository.findByCompanyAndPriorityAndIsActive(company, priority, true)
                .map(sla -> LocalDateTime.now().plusHours(sla.getResolutionTimeHours()))
                .orElse(LocalDateTime.now().plusHours(48));
    }
}
