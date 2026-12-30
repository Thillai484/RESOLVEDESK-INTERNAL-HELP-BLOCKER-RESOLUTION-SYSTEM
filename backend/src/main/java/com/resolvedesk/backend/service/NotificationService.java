package com.resolvedesk.backend.service;

import com.google.firebase.messaging.*;
import com.resolvedesk.backend.model.entity.DeviceToken;
import com.resolvedesk.backend.model.entity.Notification;
import com.resolvedesk.backend.model.entity.Profile;
import com.resolvedesk.backend.model.enums.NotificationType;
import com.resolvedesk.backend.repository.DeviceTokenRepository;
import com.resolvedesk.backend.repository.NotificationRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class NotificationService {

    private static final Logger log = LoggerFactory.getLogger(NotificationService.class);

    private final NotificationRepository notificationRepository;
    private final DeviceTokenRepository deviceTokenRepository;

    public NotificationService(NotificationRepository notificationRepository,
                                DeviceTokenRepository deviceTokenRepository) {
        this.notificationRepository = notificationRepository;
        this.deviceTokenRepository = deviceTokenRepository;
    }

    @Transactional
    public void send(Profile recipient, NotificationType type, String title, String message, UUID referenceId, String referenceType) {
        Notification notification = Notification.builder()
                .recipient(recipient)
                .type(type)
                .title(title)
                .message(message)
                .referenceId(referenceId)
                .referenceType(referenceType)
                .build();
        notificationRepository.save(notification);
        sendFcmPush(recipient, title, message);
    }

    private void sendFcmPush(Profile recipient, String title, String body) {
        List<DeviceToken> tokens = deviceTokenRepository.findByProfileAndIsActive(recipient, true);
        if (tokens.isEmpty()) return;

        tokens.forEach(dt -> {
            try {
                Message msg = Message.builder()
                        .setNotification(com.google.firebase.messaging.Notification.builder()
                                .setTitle(title)
                                .setBody(body)
                                .build())
                        .setToken(dt.getFcmToken())
                        .build();
                FirebaseMessaging.getInstance().send(msg);
            } catch (FirebaseMessagingException e) {
                log.warn("FCM send failed for token {}: {}", dt.getFcmToken(), e.getMessage());
                if (e.getMessagingErrorCode() == MessagingErrorCode.UNREGISTERED) {
                    dt.setIsActive(false);
                    deviceTokenRepository.save(dt);
                }
            }
        });
    }

    public Page<Notification> getForProfile(Profile profile, Pageable pageable) {
        return notificationRepository.findByRecipientOrderByCreatedAtDesc(profile, pageable);
    }

    public long countUnread(Profile profile) {
        return notificationRepository.countByRecipientAndIsRead(profile, false);
    }

    @Transactional
    public void markAllRead(Profile profile) {
        notificationRepository.markAllReadForProfile(profile);
    }

    @Transactional
    public void markRead(UUID notificationId, Profile profile) {
        notificationRepository.findById(notificationId).ifPresent(n -> {
            if (!n.getRecipient().getId().equals(profile.getId())) {
                throw new com.resolvedesk.backend.exception.ResourceNotFoundException(
                        "Notification", notificationId.toString());
            }
            n.setIsRead(true);
            n.setReadAt(LocalDateTime.now());
            notificationRepository.save(n);
        });
    }

    @Transactional
    public void registerToken(Profile profile, String fcmToken, String deviceType) {
        deviceTokenRepository.findByFcmToken(fcmToken).ifPresentOrElse(
                dt -> {
                    dt.setProfile(profile);
                    dt.setIsActive(true);
                    deviceTokenRepository.save(dt);
                },
                () -> deviceTokenRepository.save(DeviceToken.builder()
                        .profile(profile).fcmToken(fcmToken).deviceType(deviceType).isActive(true).build())
        );
    }
}
