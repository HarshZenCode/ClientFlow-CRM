package com.clientflow.crm.controller;

import com.clientflow.crm.dto.AdminDtos;
import com.clientflow.crm.dto.ApiResponse;
import com.clientflow.crm.dto.LeadDtos;
import com.clientflow.crm.dto.PageResponse;
import com.clientflow.crm.security.CurrentUser;
import com.clientflow.crm.service.InquiryService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Admin console")
public class AdminController {

    private final InquiryService inquiries;

    @GetMapping("/overview")
    @Operation(summary = "Live counts, charts, recent inquiries, follow-ups and latest signups")
    public ApiResponse<AdminDtos.Overview> overview(@AuthenticationPrincipal CurrentUser actor) {
        return ApiResponse.ok(inquiries.overview(actor));
    }

    @GetMapping("/inquiries")
    @Operation(summary = "All inquiries with stage filter (NEW, ASSIGNED, CONNECTED, NOT_CONNECTED, FOLLOW_UP, CONVERTED, LOST), search and paging")
    public PageResponse<AdminDtos.Row> inquiriesList(@AuthenticationPrincipal CurrentUser actor,
                                                     @RequestParam(required = false) String stage,
                                                     @RequestParam(required = false) String q,
                                                     @RequestParam(defaultValue = "0") int page,
                                                     @RequestParam(defaultValue = "10") int size) {
        return inquiries.inquiries(actor, stage, q, page, size);
    }

    @PostMapping("/inquiries/{id}/calls")
    @Operation(summary = "Log a call outcome (connected or not connected) with optional follow-up date")
    public ApiResponse<AdminDtos.Row> logCall(@AuthenticationPrincipal CurrentUser actor, @PathVariable UUID id,
                                              @Valid @RequestBody AdminDtos.CallRequest request) {
        return ApiResponse.ok("Call logged", inquiries.logCall(actor, id, request));
    }

    @PatchMapping("/inquiries/{id}/assign")
    @Operation(summary = "Assign an inquiry to a sales representative")
    public ApiResponse<AdminDtos.Row> assign(@AuthenticationPrincipal CurrentUser actor, @PathVariable UUID id,
                                             @RequestBody LeadDtos.AssignRequest request) {
        return ApiResponse.ok("Inquiry assigned", inquiries.assign(actor, id, request));
    }
}
