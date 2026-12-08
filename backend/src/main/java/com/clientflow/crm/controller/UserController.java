package com.clientflow.crm.controller;

import com.clientflow.crm.dto.ApiResponse;
import com.clientflow.crm.dto.PageResponse;
import com.clientflow.crm.dto.UserDtos;
import com.clientflow.crm.security.CurrentUser;
import com.clientflow.crm.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
@Tag(name = "Users and Profile")
public class UserController {

    private final UserService userService;

    @GetMapping("/users")
    @Operation(summary = "List users (admin)")
    public PageResponse<UserDtos.Response> list(@AuthenticationPrincipal CurrentUser actor,
                                                @RequestParam(required = false) String q,
                                                @RequestParam(defaultValue = "0") int page,
                                                @RequestParam(defaultValue = "10") int size) {
        return userService.list(actor, q, page, size);
    }

    @GetMapping("/users/options")
    @Operation(summary = "Active users for assignment dropdowns (all roles)")
    public ApiResponse<List<UserDtos.Option>> options() {
        return ApiResponse.ok(userService.options());
    }

    @PostMapping("/users")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Create a sales representative or administrator (admin)")
    public ApiResponse<UserDtos.Response> create(@AuthenticationPrincipal CurrentUser actor,
                                                 @Valid @RequestBody UserDtos.CreateRequest request) {
        return ApiResponse.ok("User created", userService.create(actor, request));
    }

    @PatchMapping("/users/{id}")
    @Operation(summary = "Update user details, role or active status (admin)")
    public ApiResponse<UserDtos.Response> update(@AuthenticationPrincipal CurrentUser actor, @PathVariable UUID id,
                                                 @Valid @RequestBody UserDtos.UpdateRequest request) {
        return ApiResponse.ok(userService.update(actor, id, request));
    }

    @PostMapping("/users/{id}/reset-password")
    @Operation(summary = "Generate a temporary password, shown once (admin)")
    public ApiResponse<UserDtos.TemporaryPassword> resetPassword(@AuthenticationPrincipal CurrentUser actor,
                                                                 @PathVariable UUID id) {
        return ApiResponse.ok(userService.resetPassword(actor, id));
    }

    @PatchMapping("/profile")
    @Operation(summary = "Update own profile")
    public ApiResponse<UserDtos.Response> updateProfile(@AuthenticationPrincipal CurrentUser actor,
                                                        @Valid @RequestBody UserDtos.ProfileRequest request) {
        return ApiResponse.ok("Profile updated", userService.updateProfile(actor, request));
    }
}
