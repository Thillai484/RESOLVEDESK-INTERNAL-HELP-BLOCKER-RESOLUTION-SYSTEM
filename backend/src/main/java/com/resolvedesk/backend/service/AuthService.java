package com.resolvedesk.backend.service;

import com.resolvedesk.backend.exception.BadRequestException;
import com.resolvedesk.backend.exception.ResourceNotFoundException;
import com.resolvedesk.backend.model.dto.AuthResponse;
import com.resolvedesk.backend.model.entity.Company;
import com.resolvedesk.backend.model.entity.Invitation;
import com.resolvedesk.backend.model.entity.Profile;
import com.resolvedesk.backend.model.enums.InvitationStatus;
import com.resolvedesk.backend.repository.CompanyRepository;
import com.resolvedesk.backend.repository.InvitationRepository;
import com.resolvedesk.backend.repository.ProfileRepository;
import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseAuthException;
import com.google.firebase.auth.FirebaseToken;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Optional;

@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);

    private final ProfileRepository profileRepository;
    private final InvitationRepository invitationRepository;
    private final CompanyRepository companyRepository;

    public AuthService(ProfileRepository profileRepository,
                       InvitationRepository invitationRepository,
                       CompanyRepository companyRepository) {
        this.profileRepository = profileRepository;
        this.invitationRepository = invitationRepository;
        this.companyRepository = companyRepository;
    }

    public AuthResponse verifyAndGetProfile(String idToken) {
        FirebaseToken decoded = verifyToken(idToken);
        String uid = decoded.getUid();
        String email = decoded.getEmail();

        Profile profile = profileRepository.findByFirebaseUid(uid)
                .or(() -> profileRepository.findByEmail(email))
                .orElseThrow(() -> new BadRequestException("No account found. Please contact your administrator to get an invitation."));

        if (!profile.getIsActive()) {
            throw new BadRequestException("Your account has been deactivated. Contact your administrator.");
        }

        // Update Firebase UID and last login
        if (profile.getFirebaseUid() == null) {
            profile.setFirebaseUid(uid);
        }
        profile.setLastLoginAt(LocalDateTime.now());
        if (profile.getAvatarUrl() == null && decoded.getPicture() != null) {
            profile.setAvatarUrl(decoded.getPicture());
        }
        profileRepository.save(profile);

        Company company = profile.getCompany();
        return new AuthResponse(
                profile.getId(), profile.getEmail(), profile.getFullName(),
                profile.getAvatarUrl(), profile.getRole(),
                company.getId(), company.getName(), profile.getIsActive()
        );
    }

    @Transactional
    public AuthResponse registerWithInvitation(String idToken, String invitationToken) {
        FirebaseToken decoded = verifyToken(idToken);
        String uid = decoded.getUid();
        String email = decoded.getEmail();

        Invitation invitation = invitationRepository.findByToken(invitationToken)
                .orElseThrow(() -> new BadRequestException("Invalid invitation token"));

        if (invitation.getStatus() != InvitationStatus.PENDING) {
            throw new BadRequestException("Invitation has already been used or expired");
        }
        if (invitation.getExpiresAt().isBefore(LocalDateTime.now())) {
            invitation.setStatus(InvitationStatus.EXPIRED);
            invitationRepository.save(invitation);
            throw new BadRequestException("Invitation has expired");
        }
        if (!invitation.getEmail().equalsIgnoreCase(email)) {
            throw new BadRequestException("This invitation was sent to a different email address");
        }

        // Check if profile already exists
        Optional<Profile> existing = profileRepository.findByEmail(email);
        if (existing.isPresent()) {
            Profile p = existing.get();
            p.setFirebaseUid(uid);
            p.setLastLoginAt(LocalDateTime.now());
            profileRepository.save(p);
            acceptInvitation(invitation);
            return toAuthResponse(p);
        }

        // Create new profile
        Profile profile = Profile.builder()
                .company(invitation.getCompany())
                .firebaseUid(uid)
                .email(email)
                .fullName(invitation.getFullName())
                .avatarUrl(decoded.getPicture())
                .role(invitation.getRole())
                .isActive(true)
                .lastLoginAt(LocalDateTime.now())
                .build();
        profileRepository.save(profile);

        acceptInvitation(invitation);
        return toAuthResponse(profile);
    }

    private void acceptInvitation(Invitation invitation) {
        invitation.setStatus(InvitationStatus.ACCEPTED);
        invitation.setAcceptedAt(LocalDateTime.now());
        invitationRepository.save(invitation);
    }

    private FirebaseToken verifyToken(String idToken) {
        try {
            return FirebaseAuth.getInstance().verifyIdToken(idToken);
        } catch (FirebaseAuthException e) {
            throw new BadRequestException("Invalid Firebase token: " + e.getMessage());
        }
    }

    private AuthResponse toAuthResponse(Profile p) {
        Company company = p.getCompany();
        return new AuthResponse(p.getId(), p.getEmail(), p.getFullName(),
                p.getAvatarUrl(), p.getRole(),
                company.getId(), company.getName(), p.getIsActive());
    }
}
