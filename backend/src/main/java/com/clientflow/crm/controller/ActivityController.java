package com.clientflow.crm.controller;

import com.clientflow.crm.dto.ActivityDtos;
import com.clientflow.crm.dto.ApiResponse;
import com.clientflow.crm.security.CurrentUser;
import com.clientflow.crm.service.ActivityService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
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
@Tag(name = "Activities and Notes")
public class ActivityController {

    private final ActivityService activityService;

    @GetMapping("/activities")
    @Operation(summary = "Recent activities (no parameters) or a chronological timeline for one record")
    public ApiResponse<List<ActivityDtos.Response>> activities(@AuthenticationPrincipal CurrentUser actor,
                                                               @RequestParam(required = false) UUID leadId,
                                                               @RequestParam(required = false) UUID customerId,
                                                               @RequestParam(required = false) UUID dealId,
                                                               @RequestParam(required = false) UUID companyId) {
        if (leadId == null && customerId == null && dealId == null && companyId == null) {
            return activityService.recent(actor, 25);
        }
        return ApiResponse.ok(activityService.timeline(actor, leadId, customerId, dealId, companyId));
    }

    @PostMapping("/activities")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Record a call, meeting, email, follow-up or note")
    public ApiResponse<ActivityDtos.Response> create(@AuthenticationPrincipal CurrentUser actor,
                                                     @Valid @RequestBody ActivityDtos.CreateRequest request) {
        return ApiResponse.ok("Activity recorded", activityService.create(actor, request));
    }

    @GetMapping("/notes")
    @Operation(summary = "Notes for a lead, customer or deal")
    public ApiResponse<List<ActivityDtos.NoteResponse>> notes(@AuthenticationPrincipal CurrentUser actor,
                                                              @RequestParam(required = false) UUID leadId,
                                                              @RequestParam(required = false) UUID customerId,
                                                              @RequestParam(required = false) UUID dealId) {
        return ApiResponse.ok(activityService.notesFor(actor, leadId, customerId, dealId));
    }

    @PostMapping("/notes")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Add a note")
    public ApiResponse<ActivityDtos.NoteResponse> createNote(@AuthenticationPrincipal CurrentUser actor,
                                                             @Valid @RequestBody ActivityDtos.NoteRequest request) {
        return ApiResponse.ok("Note added", activityService.createNote(actor, request));
    }

    @DeleteMapping("/notes/{id}")
    @Operation(summary = "Delete own note (administrators may delete any note)")
    public ResponseEntity<Void> deleteNote(@AuthenticationPrincipal CurrentUser actor, @PathVariable UUID id) {
        activityService.deleteNote(actor, id);
        return ResponseEntity.noContent().build();
    }
}
