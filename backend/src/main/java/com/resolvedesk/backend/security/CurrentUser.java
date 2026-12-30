package com.resolvedesk.backend.security;

import com.resolvedesk.backend.model.entity.Profile;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

public class CurrentUser {

    private CurrentUser() {}

    public static Profile get() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof Profile profile) {
            return profile;
        }
        throw new IllegalStateException("No authenticated user in context");
    }
}
