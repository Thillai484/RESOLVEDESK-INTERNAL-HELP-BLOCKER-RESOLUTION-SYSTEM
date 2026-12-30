package com.resolvedesk.backend.controller;

import com.resolvedesk.backend.model.entity.Notification;
import com.resolvedesk.backend.security.CurrentUser;
import com.resolvedesk.backend.service.NotificationService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/notifications")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping
    public ResponseEntity<Page<Notification>> list(
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(notificationService.getForProfile(
                CurrentUser.get(), PageRequest.of(page, size)));
    }

    @GetMapping("/unread-count")
    public ResponseEntity<Map<String, Long>> unreadCount() {
        return ResponseEntity.ok(Map.of("count", notificationService.countUnread(CurrentUser.get())));
    }

    @PostMapping("/mark-all-read")
    public ResponseEntity<Void> markAllRead() {
        notificationService.markAllRead(CurrentUser.get());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/read")
    public ResponseEntity<Void> markRead(@PathVariable UUID id) {
        notificationService.markRead(id, CurrentUser.get());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/register-token")
    public ResponseEntity<Void> registerToken(@RequestBody Map<String, String> body) {
        notificationService.registerToken(CurrentUser.get(), body.get("fcmToken"), body.get("deviceType"));
        return ResponseEntity.noContent().build();
    }
}
