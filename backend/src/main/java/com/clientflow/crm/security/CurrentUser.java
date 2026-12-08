package com.clientflow.crm.security;

import com.clientflow.crm.enums.Role;

import java.util.UUID;

/** Authenticated principal resolved from the access-token cookie. */
public record CurrentUser(UUID id, String email, String fullName, Role role) {
    public boolean isAdmin() {
        return role == Role.ADMIN;
    }
}
