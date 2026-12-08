package com.clientflow.crm.dto;

import com.clientflow.crm.entity.User;
import com.clientflow.crm.enums.Role;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.UUID;

public final class UserDtos {

    private UserDtos() {}

    public record Response(UUID id, String fullName, String email, String phone, Role role,
                           boolean active, Instant createdAt, Instant updatedAt) {
        public static Response from(User u) {
            return new Response(u.getId(), u.getFullName(), u.getEmail(), u.getPhone(), u.getRole(),
                    u.isActive(), u.getCreatedAt(), u.getUpdatedAt());
        }
    }

    public record Option(UUID id, String fullName, Role role) {
        public static Option from(User u) {
            return new Option(u.getId(), u.getFullName(), u.getRole());
        }
    }

    public record CreateRequest(
            @Schema(example = "Priya Nair") @NotBlank @Size(max = 120) String fullName,
            @Schema(example = "priya@example.com") @NotBlank @Email @Size(max = 255) String email,
            @Schema(example = "+919812345678") @Size(max = 30) String phone,
            @NotNull Role role,
            @Schema(example = "TempPass#2026") @NotBlank @Size(min = 10, max = 72) String initialPassword) {}

    public record UpdateRequest(
            @Size(max = 120) String fullName,
            @Email @Size(max = 255) String email,
            @Size(max = 30) String phone,
            Role role,
            Boolean active) {}

    public record ProfileRequest(
            @NotBlank @Size(max = 120) String fullName,
            @NotBlank @Email @Size(max = 255) String email,
            @Size(max = 30) String phone) {}

    public record TemporaryPassword(UUID userId, String temporaryPassword, String note) {}
}
