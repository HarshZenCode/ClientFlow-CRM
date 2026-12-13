package com.clientflow.crm.controller;

import com.clientflow.crm.dto.ApiResponse;
import com.clientflow.crm.dto.CompanyDtos;
import com.clientflow.crm.dto.PageResponse;
import com.clientflow.crm.security.CurrentUser;
import com.clientflow.crm.service.CompanyService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.ResponseStatus;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/companies")
@RequiredArgsConstructor
@Tag(name = "Companies")
public class CompanyController {

    private final CompanyService companyService;

    @GetMapping
    @Operation(summary = "Search and list companies")
    public PageResponse<CompanyDtos.Response> list(@RequestParam(required = false) String q,
                                                   @RequestParam(required = false) String industry,
                                                   @RequestParam(defaultValue = "0") int page,
                                                   @RequestParam(defaultValue = "10") int size,
                                                   @RequestParam(required = false) String sort) {
        return companyService.list(q, industry, page, size, sort);
    }

    @GetMapping("/industries")
    @Operation(summary = "Distinct industries for filters")
    public ApiResponse<List<String>> industries() {
        return ApiResponse.ok(companyService.industries());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Company detail with customers, deals, won value and activity")
    public ApiResponse<CompanyDtos.Detail> detail(@AuthenticationPrincipal CurrentUser actor, @PathVariable UUID id) {
        return ApiResponse.ok(companyService.detail(actor, id));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Create company")
    public ApiResponse<CompanyDtos.Response> create(@Valid @RequestBody CompanyDtos.Request request) {
        return ApiResponse.ok("Company created", companyService.create(request));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update company")
    public ApiResponse<CompanyDtos.Response> update(@PathVariable UUID id, @Valid @RequestBody CompanyDtos.Request request) {
        return ApiResponse.ok("Company updated", companyService.update(id, request));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Archive company (admin)")
    public ResponseEntity<Void> archive(@AuthenticationPrincipal CurrentUser actor, @PathVariable UUID id) {
        companyService.archive(actor, id);
        return ResponseEntity.noContent().build();
    }
}

