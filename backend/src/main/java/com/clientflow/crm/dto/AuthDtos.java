package com.clientflow.crm.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class AuthDtos {

    private AuthDtos() {}

    @Schema(description = "Credentials for signing in")
    public record LoginRequest(
            @Schema(example = "admin@clientflow.local") @NotBlank @Email String email,
            @Schema(example = "ClientFlowDev!2026") @NotBlank String password) {}

    public record ChangePasswordRequest(
            @NotBlank String currentPassword,
            @NotBlank @Size(min = 10, max = 72, message = "Password must be between 10 and 72 characters") String newPassword) {}
}
