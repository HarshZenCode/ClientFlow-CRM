package com.clientflow.crm.controller;

import com.clientflow.crm.dto.ApiResponse;
import com.clientflow.crm.dto.LeadDtos;
import com.clientflow.crm.dto.PageResponse;
import com.clientflow.crm.enums.LeadSource;
import com.clientflow.crm.enums.LeadStatus;
import com.clientflow.crm.enums.Priority;
import com.clientflow.crm.security.CurrentUser;
import com.clientflow.crm.service.LeadService;
import com.clientflow.crm.util.CsvResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/leads")
@RequiredArgsConstructor
@Tag(name = "Leads")
public class LeadController {

    private final LeadService leadService;

    @GetMapping
    @Operation(summary = "List leads with search, filters, sorting and pagination")
    public PageResponse<LeadDtos.Summary> list(@AuthenticationPrincipal CurrentUser actor,
                                               @RequestParam(required = false) String q,
                                               @RequestParam(required = false) LeadStatus status,
                                               @RequestParam(required = false) LeadSource source,
                                               @RequestParam(required = false) Priority priority,
                                               @RequestParam(required = false) UUID assignedTo,
                                               @RequestParam(required = false) Boolean archived,
                                               @RequestParam(defaultValue = "0") int page,
                                               @RequestParam(defaultValue = "10") int size,
                                               @RequestParam(required = false) String sort) {
        var query = new LeadDtos.ListQuery(q, status, source, priority, assignedTo, archived);
        return leadService.list(actor, query, page, size, sort);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Create lead")
    public ApiResponse<LeadDtos.Summary> create(@AuthenticationPrincipal CurrentUser actor,
                                                @Valid @RequestBody LeadDtos.CreateRequest request) {
        return ApiResponse.ok("Lead created", leadService.create(actor, request));
    }

    @GetMapping("/export")
    @Operation(summary = "Export leads as CSV, honouring the same filters as the list")
    public ResponseEntity<String> export(@AuthenticationPrincipal CurrentUser actor,
                                         @RequestParam(required = false) String q,
                                         @RequestParam(required = false) LeadStatus status,
                                         @RequestParam(required = false) LeadSource source,
                                         @RequestParam(required = false) Priority priority,
                                         @RequestParam(required = false) UUID assignedTo) {
        var query = new LeadDtos.ListQuery(q, status, source, priority, assignedTo, false);
        return CsvResponse.of("leads.csv", leadService.exportCsv(actor, query));
    }

    @GetMapping("/import/template")
    @Operation(summary = "Download the lead import CSV template")
    public ResponseEntity<String> template() {
        return CsvResponse.of("lead-import-template.csv", leadService.importTemplate());
    }

    @PostMapping(value = "/import", consumes = "multipart/form-data")
    @Operation(summary = "Import leads from CSV (max 1 MB, max 500 rows). Rows are validated individually.")
    public ApiResponse<LeadDtos.ImportResult> importCsv(@AuthenticationPrincipal CurrentUser actor,
                                                        @Schema(type = "string", format = "binary")
                                                        @RequestParam("file") MultipartFile file) throws IOException {
        return ApiResponse.ok("Import finished", leadService.importCsv(actor, file));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Lead detail with activities, notes and tasks")
    public ApiResponse<LeadDtos.Detail> detail(@AuthenticationPrincipal CurrentUser actor, @PathVariable UUID id) {
        return ApiResponse.ok(leadService.detail(actor, id));
    }

    @PatchMapping("/{id}")
    @Operation(summary = "Partially update lead, including status changes")
    public ApiResponse<LeadDtos.Summary> update(@AuthenticationPrincipal CurrentUser actor, @PathVariable UUID id,
                                                @Valid @RequestBody LeadDtos.UpdateRequest request) {
        return ApiResponse.ok("Lead updated", leadService.update(actor, id, request));
    }

    @PatchMapping("/{id}/assign")
    @Operation(summary = "Assign lead to a sales representative (admin)")
    public ApiResponse<LeadDtos.Summary> assign(@AuthenticationPrincipal CurrentUser actor, @PathVariable UUID id,
                                                @RequestBody LeadDtos.AssignRequest request) {
        return ApiResponse.ok("Lead assigned", leadService.assign(actor, id, request));
    }

    @PostMapping("/{id}/convert")
    @Operation(summary = "Convert a qualified lead into a customer, optionally creating a deal (transactional)")
    public ApiResponse<LeadDtos.ConvertResult> convert(@AuthenticationPrincipal CurrentUser actor, @PathVariable UUID id,
                                                       @Valid @RequestBody(required = false) LeadDtos.ConvertRequest request) {
        LeadDtos.ConvertRequest body = request == null ? new LeadDtos.ConvertRequest(false, null) : request;
        return ApiResponse.ok("Lead converted", leadService.convert(actor, id, body));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Archive lead (history is kept)")
    public ResponseEntity<Void> archive(@AuthenticationPrincipal CurrentUser actor, @PathVariable UUID id) {
        leadService.archive(actor, id);
        return ResponseEntity.noContent().build();
    }
}
