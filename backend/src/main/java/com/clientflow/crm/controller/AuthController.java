package com.clientflow.crm.controller;

import com.clientflow.crm.dto.ApiResponse;
import com.clientflow.crm.dto.AuthDtos;
import com.clientflow.crm.dto.UserDtos;
import com.clientflow.crm.security.AuthCookies;
import com.clientflow.crm.security.CurrentUser;
import com.clientflow.crm.service.AuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
@Tag(name = "Authentication")
public class AuthController {

    private final AuthService authService;

    @PostMapping("/login")
    @Operation(summary = "Sign in", description = "Sets CF_ACCESS and CF_REFRESH HttpOnly cookies. Rate limited to 10 attempts per minute.")
    public ApiResponse<UserDtos.Response> login(@Valid @RequestBody AuthDtos.LoginRequest request, HttpServletResponse response) {
        return ApiResponse.ok("Signed in", authService.login(request, response));
    }

    @PostMapping("/refresh")
    @Operation(summary = "Rotate session", description = "Exchanges the refresh cookie for a new access and refresh token pair.")
    public ApiResponse<UserDtos.Response> refresh(@CookieValue(name = AuthCookies.REFRESH, required = false) String refreshToken,
                                                  HttpServletResponse response) {
        return ApiResponse.ok(authService.refresh(refreshToken, response));
    }

    @PostMapping("/logout")
    @Operation(summary = "Sign out and revoke the refresh token")
    public ApiResponse<Void> logout(@CookieValue(name = AuthCookies.REFRESH, required = false) String refreshToken,
                                    HttpServletResponse response) {
        authService.logout(refreshToken, response);
        return ApiResponse.ok("Signed out", null);
    }

    @GetMapping("/me")
    @Operation(summary = "Current user profile")
    public ApiResponse<UserDtos.Response> me(@AuthenticationPrincipal CurrentUser actor) {
        return ApiResponse.ok(authService.me(actor));
    }

    @PostMapping("/change-password")
    @Operation(summary = "Change own password", description = "Signs out all other sessions and issues a fresh session for this browser.")
    public ApiResponse<Void> changePassword(@AuthenticationPrincipal CurrentUser actor,
                                            @Valid @RequestBody AuthDtos.ChangePasswordRequest request,
                                            HttpServletResponse response) {
        authService.changePassword(actor, request, response);
        return ApiResponse.ok("Password updated", null);
    }
}
