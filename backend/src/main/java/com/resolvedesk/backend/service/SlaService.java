package com.resolvedesk.backend.service;

import com.resolvedesk.backend.model.entity.*;
import com.resolvedesk.backend.model.enums.NotificationType;
import com.resolvedesk.backend.model.enums.Priority;
import com.resolvedesk.backend.model.enums.RequestStatus;
import com.resolvedesk.backend.model.enums.SlaStatus;
import com.resolvedesk.backend.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;

@Service
public class SlaService {

    private static final Logger log = LoggerFactory.getLogger(SlaService.class);

    private final SlaPolicyRepository slaPolicyRepository;
    private final RequestRepository   requestRepository;
    private final CompanyRepository   companyRepository;
    private final EscalationRepository escalationRepository;
    private final NotificationService  notificationService;
    private final ProfileRepository    profileRepository;

    public SlaService(SlaPolicyRepository slaPolicyRepository,
                      RequestRepository requestRepository,
                      CompanyRepository companyRepository,
                      EscalationRepository escalationRepository,
                      NotificationService notificationService,
                      ProfileRepository profileRepository) {
        this.slaPolicyRepository  = slaPolicyRepository;
        this.requestRepository    = requestRepository;
        this.companyRepository    = companyRepository;
        this.escalationRepository = escalationRepository;
        this.notificationService  = notificationService;
        this.profileRepository    = profileRepository;
    }

    /** Compute SLA status for a single request at the current moment. */
    public SlaStatus computeStatus(Request request) {
        if (request.getDueDate() == null) return SlaStatus.ON_TRACK;
        if (isTerminal(request.getStatus())) return SlaStatus.ON_TRACK;

        LocalDateTime now = LocalDateTime.now();
        LocalDateTime due = request.getDueDate();

        if (now.isAfter(due)) return SlaStatus.BREACHED;

        long minutesLeft = java.time.Duration.between(now, due).toMinutes();

        // Warn when less than 20% of total time remains
        Optional<SlaPolicy> policy = slaPolicyRepository.findByCompanyAndPriorityAndIsActive(
                request.getCompany(), request.getPriority(), true);

        long warnThresholdMins = policy.map(p -> (long)(p.getResolutionTimeHours() * 60 * 0.20))
                                       .orElse(60L);

        return minutesLeft <= warnThresholdMins
                ? SlaStatus.APPROACHING_DEADLINE
                : SlaStatus.ON_TRACK;
    }

    /** Compute due date for a new request based on the SLA policy. */
    public LocalDateTime computeDueDate(Company company, Priority priority) {
        return slaPolicyRepository.findByCompanyAndPriorityAndIsActive(company, priority, true)
                .map(p -> LocalDateTime.now().plusHours(p.getResolutionTimeHours()))
                .orElseGet(() -> switch (priority) {
                    case CRITICAL -> LocalDateTime.now().plusHours(4);
                    case HIGH     -> LocalDateTime.now().plusHours(24);
                    case MEDIUM   -> LocalDateTime.now().plusHours(48);
                    case LOW      -> LocalDateTime.now().plusHours(72);
                });
    }

    /** Returns SLA details map for a request (used by REST endpoint). */
    public Map<String, Object> getSlaDetails(Request request) {
        Map<String, Object> map = new LinkedHashMap<>();
        SlaStatus status = computeStatus(request);
        map.put("status",   status.name());
        map.put("dueDate",  request.getDueDate());
        map.put("priority", request.getPriority().name());

        if (request.getDueDate() != null && !isTerminal(request.getStatus())) {
            long mins = java.time.Duration.between(LocalDateTime.now(), request.getDueDate()).toMinutes();
            map.put("minutesRemaining", mins);
            map.put("hoursRemaining",  mins / 60);
            map.put("isBreached",      mins < 0);
        }
        return map;
    }

    /** Returns SLA policy list for a company. */
    public List<SlaPolicy> getPolicies(Company company) {
        return slaPolicyRepository.findByCompanyAndIsActive(company, true);
    }

    /** Save or update an SLA policy. */
    @Transactional
    public SlaPolicy upsertPolicy(Company company, Priority priority,
                                   int responseHours, int resolutionHours,
                                   boolean workingHoursOnly) {
        SlaPolicy policy = slaPolicyRepository
                .findByCompanyAndPriorityAndIsActive(company, priority, true)
                .orElseGet(() -> SlaPolicy.builder()
                        .company(company)
                        .priority(priority)
                        .name(priority.name() + " Priority SLA")
                        .isActive(true)
                        .build());

        policy.setResponseTimeHours(responseHours);
        policy.setResolutionTimeHours(resolutionHours);
        policy.setWorkingHoursOnly(workingHoursOnly);
        return slaPolicyRepository.save(policy);
    }

    /** Scheduled job: runs every 15 minutes to find SLA breaches and send alerts. */
    @Scheduled(fixedDelay = 900_000)
    @Transactional
    public void checkSlaBreaches() {
        log.info("SLA breach check started");
        LocalDateTime now = LocalDateTime.now();

        List<Company> companies = companyRepository.findAll();
        for (Company company : companies) {
            List<Request> overdue = requestRepository.findOverdueByCompany(company, now);
            for (Request request : overdue) {
                // Notify assigned agent
                if (request.getAssignedTo() != null) {
                    notificationService.send(
                            request.getAssignedTo(),
                            NotificationType.SLA_BREACHED,
                            "SLA Breached: " + request.getRequestNumber(),
                            "Request '" + request.getTitle() + "' has exceeded its SLA deadline.",
                            request.getId(), "REQUEST");
                }
                // Notify creator
                notificationService.send(
                        request.getCreatedBy(),
                        NotificationType.SLA_BREACHED,
                        "SLA Breached: " + request.getRequestNumber(),
                        "Your request has exceeded its SLA deadline.",
                        request.getId(), "REQUEST");

                // Auto-escalate CRITICAL requests that breached and have no escalation yet
                if (request.getPriority() == Priority.CRITICAL) {
                    List<Escalation> existing = escalationRepository.findByRequestOrderByCreatedAtDesc(request);
                    if (existing.isEmpty()) {
                        autoEscalate(company, request);
                    }
                }
            }

            // Warn requests approaching deadline (not yet breached)
            List<Request> active = requestRepository.findByCompanyAndStatus(company, RequestStatus.IN_PROGRESS);
            active.addAll(requestRepository.findByCompanyAndStatus(company, RequestStatus.ASSIGNED));
            for (Request request : active) {
                if (computeStatus(request) == SlaStatus.APPROACHING_DEADLINE) {
                    if (request.getAssignedTo() != null) {
                        notificationService.send(
                                request.getAssignedTo(),
                                NotificationType.SLA_WARNING,
                                "SLA Warning: " + request.getRequestNumber(),
                                "Request '" + request.getTitle() + "' is approaching its SLA deadline.",
                                request.getId(), "REQUEST");
                    }
                }
            }
        }
        log.info("SLA breach check complete");
    }

    private void autoEscalate(Company company, Request request) {
        // Find a manager or admin to escalate to
        List<com.resolvedesk.backend.model.enums.Role> escalateTo =
                List.of(com.resolvedesk.backend.model.enums.Role.MANAGER,
                        com.resolvedesk.backend.model.enums.Role.ADMIN);
        for (var role : escalateTo) {
            List<Profile> targets = profileRepository.findByCompanyAndRole(company, role);
            if (!targets.isEmpty()) {
                Profile target = targets.get(0);
                escalationRepository.save(Escalation.builder()
                        .request(request)
                        .escalatedTo(target)
                        .reason("Auto-escalated: CRITICAL request breached SLA deadline")
                        .isResolved(false)
                        .build());
                notificationService.send(target,
                        NotificationType.SLA_BREACHED,
                        "Auto-escalation: " + request.getRequestNumber(),
                        "CRITICAL request has breached SLA and been auto-escalated to you.",
                        request.getId(), "REQUEST");
                log.info("Auto-escalated request {} to {}", request.getRequestNumber(), target.getEmail());
                return;
            }
        }
    }

    private boolean isTerminal(RequestStatus status) {
        return status == RequestStatus.RESOLVED ||
               status == RequestStatus.CLOSED   ||
               status == RequestStatus.CANCELLED;
    }
}
