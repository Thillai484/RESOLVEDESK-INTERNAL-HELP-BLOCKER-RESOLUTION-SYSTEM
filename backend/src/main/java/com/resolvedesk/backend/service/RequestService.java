package com.resolvedesk.backend.service;

import com.resolvedesk.backend.exception.BadRequestException;
import com.resolvedesk.backend.exception.ResourceNotFoundException;
import com.resolvedesk.backend.model.dto.*;
import com.resolvedesk.backend.model.entity.*;
import com.resolvedesk.backend.model.enums.NotificationType;
import com.resolvedesk.backend.model.enums.Priority;
import com.resolvedesk.backend.model.enums.RequestStatus;
import com.resolvedesk.backend.model.enums.Role;
import com.resolvedesk.backend.repository.*;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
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
    private final UserDepartmentRepository userDepartmentRepository;
    private final AttachmentRepository attachmentRepository;

    public RequestService(RequestRepository requestRepository,
                          DepartmentRepository departmentRepository,
                          RequestCategoryRepository categoryRepository,
                          RequestCommentRepository commentRepository,
                          RequestHistoryRepository historyRepository,
                          RequestAssignmentRepository assignmentRepository,
                          ProfileRepository profileRepository,
                          NotificationService notificationService,
                          SlaPolicyRepository slaPolicyRepository,
                          UserDepartmentRepository userDepartmentRepository,
                          AttachmentRepository attachmentRepository) {
        this.requestRepository = requestRepository;
        this.departmentRepository = departmentRepository;
        this.categoryRepository = categoryRepository;
        this.commentRepository = commentRepository;
        this.historyRepository = historyRepository;
        this.assignmentRepository = assignmentRepository;
        this.profileRepository = profileRepository;
        this.notificationService = notificationService;
        this.slaPolicyRepository = slaPolicyRepository;
        this.userDepartmentRepository = userDepartmentRepository;
        this.attachmentRepository = attachmentRepository;
    }

    /** Departments a manager is authorized to oversee. Empty = unrestricted fallback. */
    private List<UUID> managerDeptIds(Profile manager) {
        return userDepartmentRepository.findByProfile(manager).stream()
                .map(ud -> ud.getDepartment().getId()).toList();
    }

    @Transactional
    public Request create(Profile creator, CreateRequestDto dto) {
        Department dept = departmentRepository.findById(dto.departmentId())
                .filter(d -> d.getCompany().getId().equals(creator.getCompany().getId()))
                .orElseThrow(() -> new ResourceNotFoundException("Department", dto.departmentId().toString()));

        RequestCategory category = null;
        if (dto.categoryId() != null) {
            category = categoryRepository.findById(dto.categoryId())
                    .filter(ct -> ct.getCompany().getId().equals(creator.getCompany().getId()))
                    .orElseThrow(() -> new ResourceNotFoundException("Category", dto.categoryId().toString()));
        }

        String requestNumber = generateRequestNumber(creator.getCompany());
        LocalDateTime dueDate = calculateDueDate(creator.getCompany(), dto.priority());

        Profile targetResolver = null;
        if (dto.assignToId() != null) {
            targetResolver = profileRepository.findById(dto.assignToId())
                    .orElseThrow(() -> new ResourceNotFoundException("Profile", dto.assignToId().toString()));
            boolean validRole = targetResolver.getRole() == Role.SUPPORT_AGENT
                    || targetResolver.getRole() == Role.MANAGER;
            if (!validRole || !Boolean.TRUE.equals(targetResolver.getIsActive())
                    || !targetResolver.getCompany().getId().equals(creator.getCompany().getId())) {
                throw new BadRequestException("Target must be an active Support Agent or Manager in your company");
            }
        }

        Request request = Request.builder()
                .company(creator.getCompany())
                .requestNumber(requestNumber)
                .title(dto.title())
                .description(dto.description())
                .department(dept)
                .category(category)
                .priority(dto.priority())
                .status(targetResolver != null ? RequestStatus.ASSIGNED : RequestStatus.NEW)
                .createdBy(creator)
                .assignedTo(targetResolver)
                .dueDate(dueDate)
                .build();
        Request saved = requestRepository.save(request);

        logHistory(saved, creator, "status", null, saved.getStatus().name(), "Request created");

        if (targetResolver != null) {
            assignmentRepository.save(RequestAssignment.builder()
                    .request(saved).assignedTo(targetResolver).assignedBy(creator)
                    .notes("Routed directly by requester").isCurrent(true).build());
            String roleLabel = targetResolver.getRole() == Role.SUPPORT_AGENT ? "Support Agent" : "Manager";
            logHistory(saved, creator, "assignedTo", "Unassigned", targetResolver.getFullName(),
                    "Sent directly to " + targetResolver.getFullName() + " (" + roleLabel + ")");
            notificationService.send(targetResolver, NotificationType.REQUEST_ASSIGNED,
                    "New request sent to you: " + saved.getRequestNumber(),
                    saved.getTitle(), saved.getId(), "REQUEST");
        }

        // Always notify company Admins so they can monitor every incoming request
        final Profile routedResolver = targetResolver;
        profileRepository.findByCompanyAndRoleAndIsActive(creator.getCompany(), Role.ADMIN, true)
                .forEach(admin -> notificationService.send(admin, NotificationType.REQUEST_CREATED,
                        "New request: " + saved.getRequestNumber(),
                        saved.getTitle() + (routedResolver != null
                                ? " (sent to " + routedResolver.getFullName() + ")" : " (awaiting assignment)"),
                        saved.getId(), "REQUEST"));

        return saved;
    }

    @Transactional
    public Request updateStatus(UUID requestId, Profile actor, UpdateRequestStatusDto dto) {
        Request request = getById(requestId);
        RequestStatus current = request.getStatus();
        RequestStatus next = dto.status();
        assertCanMutateStatus(request, actor, next);

        // Skip ESCALATED_STATUS_PLACEHOLDER validation
        if (!isValidTransition(current, next)) {
            throw new BadRequestException("Invalid status transition: " + current + " → " + next);
        }

        // Require a Resolution Report PDF before a Support Agent or Manager completes a request
        if ((next == RequestStatus.RESOLVED || next == RequestStatus.CLOSED)
                && (actor.getRole() == Role.SUPPORT_AGENT || actor.getRole() == Role.MANAGER)
                && !attachmentRepository.existsByRequestAndPurpose(request, "RESOLUTION")) {
            throw new BadRequestException(
                    "Please upload a Resolution Report PDF documenting what was solved before completing this request.");
        }

        if (dto.resolutionAmount() != null) {
            if (dto.resolutionAmount().compareTo(BigDecimal.ZERO) < 0) {
                throw new BadRequestException("Resolution amount cannot be negative");
            }
            if (actor.getRole() == Role.SUPPORT_AGENT || actor.getRole() == Role.MANAGER) {
                request.setResolutionAmount(dto.resolutionAmount());
            }
        }

        String oldStatus = current.name();
        request.setStatus(next);

        if (next == RequestStatus.RESOLVED) request.setResolvedAt(LocalDateTime.now());
        if (next == RequestStatus.CLOSED)   request.setClosedAt(LocalDateTime.now());

        requestRepository.save(request);
        String amountNote = (dto.resolutionAmount() != null
                && (actor.getRole() == Role.SUPPORT_AGENT || actor.getRole() == Role.MANAGER))
                ? " · Amount: ₹" + dto.resolutionAmount().toPlainString()
                : "";
        String historyNote = (dto.comment() != null ? dto.comment() : "Status updated to " + next) + amountNote;
        logHistory(request, actor, "status", oldStatus, next.name(), historyNote);

        // Add optional comment
        if (dto.comment() != null && !dto.comment().isBlank()) {
            addComment(requestId, actor, new AddCommentDto(dto.comment() + amountNote, false, null));
        }

        // Notify creator (and Admins when completed so they can review the Resolution PDF & amount)
        notificationService.send(request.getCreatedBy(),
                NotificationType.STATUS_CHANGED,
                "Request " + request.getRequestNumber() + " updated",
                "Status changed to " + next.name() + amountNote,
                request.getId(), "REQUEST");
        if (next == RequestStatus.RESOLVED || next == RequestStatus.CLOSED) {
            profileRepository.findByCompanyAndRoleAndIsActive(request.getCompany(), Role.ADMIN, true)
                    .forEach(admin -> notificationService.send(admin, NotificationType.STATUS_CHANGED,
                            "Request " + request.getRequestNumber() + " " + next.name().toLowerCase(),
                            "Resolution report uploaded by " + actor.getFullName() + amountNote,
                            request.getId(), "REQUEST"));
        }

        return request;
    }

    @Transactional
    public Request assign(UUID requestId, Profile assigner, AssignRequestDto dto) {
        Request request = getById(requestId);
        assertCanView(request, assigner);
        if (assigner.getRole() != Role.ADMIN) {
            throw new AccessDeniedException("Only administrators can assign requests");
        }
        Profile agent = profileRepository.findById(dto.agentId())
                .orElseThrow(() -> new ResourceNotFoundException("Profile", dto.agentId().toString()));
        boolean assignableRole = agent.getRole() == Role.SUPPORT_AGENT
                || agent.getRole() == Role.MANAGER;
        if (!assignableRole || !agent.getIsActive()
                || !agent.getCompany().getId().equals(assigner.getCompany().getId())) {
            throw new BadRequestException("Assignee must be an active manager or support agent in your company");
        }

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
        assertCanView(request, author);
        boolean internal = Boolean.TRUE.equals(dto.isInternal());
        if (internal && author.getRole() == Role.EMPLOYEE) {
            throw new AccessDeniedException("Only support staff can add internal notes");
        }

        RequestComment parent = null;
        if (dto.parentCommentId() != null) {
            parent = commentRepository.findById(dto.parentCommentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Comment", dto.parentCommentId().toString()));
            if (!parent.getRequest().getId().equals(requestId)) {
                throw new BadRequestException("Parent comment does not belong to this request");
            }
        }

        RequestComment comment = RequestComment.builder()
                .request(request).author(author)
                .content(dto.content()).isInternal(internal)
                .parentComment(parent).build();
        RequestComment saved = commentRepository.save(comment);

        logHistory(request, author, "comment", null, "Comment added",
                internal ? "Internal note added" : "Comment added");

        if (!internal && !author.getId().equals(request.getCreatedBy().getId())) {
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

    public Request getByIdFor(UUID id, Profile viewer) {
        Request request = getById(id);
        assertCanView(request, viewer);
        return request;
    }

    /** Role-scoped, filter-aware request listing. */
    public Page<Request> listFor(Profile profile, RequestStatus status, Priority priority,
                                 UUID deptId, String search, Pageable pageable) {
        return listFor(profile, status, priority, deptId, null, false, search, pageable);
    }

    public Page<Request> listFor(Profile profile, RequestStatus status, Priority priority,
                                 UUID deptId, java.util.Collection<RequestStatus> statuses,
                                 boolean mine, String search, Pageable pageable) {
        var company = profile.getCompany();
        boolean hasSearch = search != null && !search.isBlank();

        // Multi-status history view
        if (statuses != null && !statuses.isEmpty()) {
            if (profile.getRole() == Role.EMPLOYEE) {
                return requestRepository.listMineForEmployeeByStatuses(
                        company, profile.getId(), statuses, priority, pageable);
            }
            if (profile.getRole() == Role.SUPPORT_AGENT) {
                return requestRepository.listMineForAgentByStatuses(
                        company, profile.getId(), statuses, priority, pageable);
            }
            List<UUID> deptIds = profile.getRole() == Role.MANAGER ? managerDeptIds(profile) : List.of();
            if (profile.getRole() == Role.MANAGER && !deptIds.isEmpty()) {
                return requestRepository.listForDeptsByStatuses(company, deptIds, statuses, priority, pageable);
            }
            // ADMIN / unrestricted MANAGER: fall through to in-memory filter not supported —
            // use dept-scoped path only when deptIds present; otherwise status-set for company
            return requestRepository.listByStatuses(company, statuses, priority, deptId, pageable);
        }

        // Agent "assigned to me only" view
        if (mine && profile.getRole() == Role.SUPPORT_AGENT) {
            return requestRepository.listMineForAgent(company, profile.getId(), status, priority, pageable);
        }

        // Manager department scoping
        if (profile.getRole() == Role.MANAGER) {
            List<UUID> deptIds = managerDeptIds(profile);
            if (!deptIds.isEmpty()) {
                if (deptId != null) {
                    if (!deptIds.contains(deptId)) {
                        return Page.empty(pageable); // cannot peek outside own departments
                    }
                    return requestRepository.listVisible(company, null, null,
                            status, priority, deptId, pageable);
                }
                if (hasSearch) {
                    return requestRepository.searchForDepts(company, deptIds, search, status, priority, pageable);
                }
                return requestRepository.listForDepts(company, deptIds, status, priority, pageable);
            }
            // Manager with no department assignment: company-wide fallback
        }

        UUID employeeId = profile.getRole() == Role.EMPLOYEE ? profile.getId() : null;
        UUID agentId    = profile.getRole() == Role.SUPPORT_AGENT ? profile.getId() : null;
        if (hasSearch) {
            return requestRepository.searchVisible(company, search,
                    employeeId, agentId, pageable);
        }
        return requestRepository.listVisible(company, employeeId, agentId,
                status, priority, deptId, pageable);
    }

    /**
     * Visibility rules:
     *  - EMPLOYEE: only requests they created
     *  - SUPPORT_AGENT: unassigned requests or requests assigned to them
     *  - MANAGER / ADMIN: all requests in their company
     * Cross-company access is always denied.
     */
    public void assertCanView(Request request, Profile viewer) {
        assertSameCompany(request, viewer);
        switch (viewer.getRole()) {
            case EMPLOYEE -> {
                if (!request.getCreatedBy().getId().equals(viewer.getId())) {
                    throw new AccessDeniedException("You can only view your own requests");
                }
            }
            case SUPPORT_AGENT -> {
                Profile assignee = request.getAssignedTo();
                if (assignee != null && !assignee.getId().equals(viewer.getId())) {
                    throw new AccessDeniedException("This request is assigned to another agent");
                }
            }
            case MANAGER -> {
                List<UUID> deptIds = managerDeptIds(viewer);
                if (!deptIds.isEmpty()
                        && (request.getDepartment() == null
                            || !deptIds.contains(request.getDepartment().getId()))) {
                    throw new AccessDeniedException("This request belongs to a department you do not manage");
                }
            }
            default -> { /* ADMIN: company-wide */ }
        }
    }

    private void assertSameCompany(Request request, Profile actor) {
        if (!request.getCompany().getId().equals(actor.getCompany().getId())) {
            throw new AccessDeniedException("Access denied");
        }
    }

    private void assertCanMutateStatus(Request request, Profile actor, RequestStatus next) {
        assertCanView(request, actor);
        if (actor.getRole() == Role.ADMIN) {
            throw new AccessDeniedException(
                    "Administrators cannot change request status. Please assign the request to a Support Agent or Manager.");
        }
        if (actor.getRole() == Role.EMPLOYEE) {
            // Employees may only reopen a resolved request they own
            boolean reopenOwn = request.getStatus() == RequestStatus.RESOLVED
                    && next == RequestStatus.REOPENED
                    && request.getCreatedBy().getId().equals(actor.getId());
            if (!reopenOwn) {
                throw new AccessDeniedException("Employees cannot change request status");
            }
            return;
        }
        if (actor.getRole() == Role.SUPPORT_AGENT) {
            Profile assignee = request.getAssignedTo();
            if (assignee == null || !assignee.getId().equals(actor.getId())) {
                throw new AccessDeniedException("Only the assigned agent can update this request");
            }
        }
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
        Request request = getByIdFor(requestId, viewer);
        // Employees cannot see internal notes
        boolean canSeeInternal = viewer.getRole().name().equals("SUPPORT_AGENT") ||
                viewer.getRole().name().equals("MANAGER") ||
                viewer.getRole().name().equals("ADMIN");
        return canSeeInternal
                ? commentRepository.findByRequestOrderByCreatedAtAsc(request)
                : commentRepository.findByRequestAndIsInternalOrderByCreatedAtAsc(request, false);
    }

    public List<RequestHistory> getTimeline(UUID requestId, Profile viewer) {
        return historyRepository.findByRequestOrderByCreatedAtAsc(getByIdFor(requestId, viewer));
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
                prefix + "%", org.springframework.data.domain.PageRequest.of(0, 1));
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
