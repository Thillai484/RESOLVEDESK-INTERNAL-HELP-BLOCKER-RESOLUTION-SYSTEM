package com.resolvedesk.backend.security;

import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseAuthException;
import com.google.firebase.auth.FirebaseToken;
import com.resolvedesk.backend.model.entity.Profile;
import com.resolvedesk.backend.repository.ProfileRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Component
public class FirebaseAuthFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(FirebaseAuthFilter.class);
    private static final String BEARER_PREFIX = "Bearer ";

    private final ProfileRepository profileRepository;

    public FirebaseAuthFilter(ProfileRepository profileRepository) {
        this.profileRepository = profileRepository;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getServletPath();
        return path.equals("/auth/verify")
                || path.equals("/auth/register")
                || path.equals("/auth/register-company")
                || path.startsWith("/auth/invitation/")
                || path.startsWith("/setup/")
                || path.equals("/files/download");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {

        String authHeader = request.getHeader("Authorization");
        if (authHeader == null || !authHeader.startsWith(BEARER_PREFIX)) {
            filterChain.doFilter(request, response);
            return;
        }

        String idToken = authHeader.substring(BEARER_PREFIX.length());
        try {
            FirebaseToken decoded = FirebaseAuth.getInstance().verifyIdToken(idToken);
            String firebaseUid = decoded.getUid();
            String email       = decoded.getEmail();

            // Look up by UID first, then fall back to email
            // (handles profiles created before first Google login)
            Optional<Profile> profileOpt = profileRepository.findByFirebaseUid(firebaseUid);
            if (profileOpt.isEmpty() && email != null) {
                profileOpt = profileRepository.findByEmailIgnoreCase(email);
                // Persist the Firebase UID now that we know it
                profileOpt.ifPresent(p -> {
                    if (p.getFirebaseUid() == null) {
                        p.setFirebaseUid(firebaseUid);
                        if (p.getAvatarUrl() == null && decoded.getPicture() != null) {
                            p.setAvatarUrl(decoded.getPicture());
                        }
                        p.setLastLoginAt(LocalDateTime.now());
                        profileRepository.save(p);
                    }
                });
            }

            if (profileOpt.isEmpty() || !profileOpt.get().getIsActive()) {
                log.warn("Access denied for Firebase user. uid={}, email={}, profileFound={}, active={}",
                        firebaseUid, email, profileOpt.isPresent(),
                        profileOpt.map(Profile::getIsActive).orElse(null));
                writeJsonError(response, HttpServletResponse.SC_FORBIDDEN,
                        "No active account found. Please contact your administrator.");
                return;
            }

            Profile profile       = profileOpt.get();
            String  roleAuthority = "ROLE_" + profile.getRole().name();

            UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                    profile, null,
                    List.of(new SimpleGrantedAuthority(roleAuthority))
            );
            SecurityContextHolder.getContext().setAuthentication(auth);

        } catch (FirebaseAuthException e) {
            log.warn("Invalid Firebase token: {}", e.getMessage());
            writeJsonError(response, HttpServletResponse.SC_UNAUTHORIZED, "Invalid or expired token");
            return;
        }

        filterChain.doFilter(request, response);
    }

    private void writeJsonError(HttpServletResponse response, int status, String message) throws IOException {
        response.setStatus(status);
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        response.getWriter().write("{\"status\":" + status + ",\"message\":\"" + message.replace("\"", "\\\"") + "\"}");
    }
}
