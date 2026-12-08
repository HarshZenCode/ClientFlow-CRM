package com.clientflow.crm.controller;

import com.clientflow.crm.dto.ApiResponse;
import com.clientflow.crm.dto.DealDtos;
import com.clientflow.crm.dto.PageResponse;
import com.clientflow.crm.enums.DealStage;
import com.clientflow.crm.enums.Priority;
import com.clientflow.crm.security.CurrentUser;
import com.clientflow.crm.service.DealService;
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

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/deals")
@RequiredArgsConstructor
@Tag(name = "Deals and Pipeline")
public class DealController {

    private final DealService dealService;

    @GetMapping
    @Operation(summary = "List deals (table view)")
    public PageResponse<DealDtos.Summary> list(@AuthenticationPrincipal CurrentUser actor,
                                               @RequestParam(required = false) String q,
                                               @RequestParam(required = false) DealStage stage,
                                               @RequestParam(required = false) UUID assignedTo,
                                               @RequestParam(required = false) UUID customerId,
                                               @RequestParam(required = false) UUID companyId,
                                               @RequestParam(required = false) Priority priority,
                                               @RequestParam(defaultValue = "0") int page,
                                               @RequestParam(defaultValue = "10") int size,
                                               @RequestParam(required = false) String sort) {
        var query = new DealDtos.ListQuery(q, stage, assignedTo, customerId, companyId, priority);
        return dealService.list(actor, query, page, size, sort);
    }

    @GetMapping("/board")
    @Operation(summary = "Kanban board grouped by pipeline stage with column totals")
    public ApiResponse<DealDtos.Board> board(@AuthenticationPrincipal CurrentUser actor,
                                             @RequestParam(required = false) String q,
                                             @RequestParam(required = false) UUID assignedTo,
                                             @RequestParam(required = false) Priority priority) {
        var query = new DealDtos.ListQuery(q, null, assignedTo, null, null, priority);
        return ApiResponse.ok(dealService.board(actor, query));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Create deal")
    public ApiResponse<DealDtos.Summary> create(@AuthenticationPrincipal CurrentUser actor,
                                                @Valid @RequestBody DealDtos.CreateRequest request) {
        return ApiResponse.ok("Deal created", dealService.create(actor, request));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Deal detail with activities and notes")
    public ApiResponse<DealDtos.Detail> detail(@AuthenticationPrincipal CurrentUser actor, @PathVariable UUID id) {
        return ApiResponse.ok(dealService.detail(actor, id));
    }

    @PatchMapping("/{id}")
    @Operation(summary = "Update deal fields")
    public ApiResponse<DealDtos.Summary> update(@AuthenticationPrincipal CurrentUser actor, @PathVariable UUID id,
                                                @Valid @RequestBody DealDtos.UpdateRequest request) {
        return ApiResponse.ok("Deal updated", dealService.update(actor, id, request));
    }

    @PatchMapping("/{id}/stage")
    @Operation(summary = "Move deal to another pipeline stage (validates transitions; lostReason required for LOST)")
    public ApiResponse<DealDtos.Summary> changeStage(@AuthenticationPrincipal CurrentUser actor, @PathVariable UUID id,
                                                     @Valid @RequestBody DealDtos.StageRequest request) {
        return ApiResponse.ok("Deal stage updated", dealService.changeStage(actor, id, request));
    }
}
