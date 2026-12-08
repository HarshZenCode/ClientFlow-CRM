package com.clientflow.crm.controller;

import com.clientflow.crm.dto.ApiResponse;
import com.clientflow.crm.dto.CustomerDtos;
import com.clientflow.crm.dto.PageResponse;
import com.clientflow.crm.enums.CustomerStatus;
import com.clientflow.crm.security.CurrentUser;
import com.clientflow.crm.service.CustomerService;
import com.clientflow.crm.util.CsvResponse;
import io.swagger.v3.oas.annotations.Operation;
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
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/customers")
@RequiredArgsConstructor
@Tag(name = "Customers")
public class CustomerController {

    private final CustomerService customerService;

    @GetMapping
    @Operation(summary = "Search and list customers")
    public PageResponse<CustomerDtos.Summary> list(@AuthenticationPrincipal CurrentUser actor,
                                                   @RequestParam(required = false) String q,
                                                   @RequestParam(required = false) CustomerStatus status,
                                                   @RequestParam(required = false) UUID assignedTo,
                                                   @RequestParam(required = false) UUID companyId,
                                                   @RequestParam(required = false) Boolean archived,
                                                   @RequestParam(defaultValue = "0") int page,
                                                   @RequestParam(defaultValue = "10") int size,
                                                   @RequestParam(required = false) String sort) {
        return customerService.list(actor, q, status, assignedTo, companyId, archived, page, size, sort);
    }

    @GetMapping("/export")
    @Operation(summary = "Export customers as CSV")
    public ResponseEntity<String> export(@AuthenticationPrincipal CurrentUser actor,
                                         @RequestParam(required = false) String q,
                                         @RequestParam(required = false) CustomerStatus status) {
        return CsvResponse.of("customers.csv", customerService.exportCsv(actor, q, status));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Customer detail with deals, tasks, activities and notes")
    public ApiResponse<CustomerDtos.Detail> detail(@AuthenticationPrincipal CurrentUser actor, @PathVariable UUID id) {
        return ApiResponse.ok(customerService.detail(actor, id));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Create customer")
    public ApiResponse<CustomerDtos.Response> create(@AuthenticationPrincipal CurrentUser actor,
                                                     @Valid @RequestBody CustomerDtos.Request request) {
        return ApiResponse.ok("Customer created", customerService.create(actor, request));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update customer")
    public ApiResponse<CustomerDtos.Response> update(@AuthenticationPrincipal CurrentUser actor, @PathVariable UUID id,
                                                     @Valid @RequestBody CustomerDtos.Request request) {
        return ApiResponse.ok("Customer updated", customerService.update(actor, id, request));
    }

    @PatchMapping("/{id}/status")
    @Operation(summary = "Change customer status")
    public ApiResponse<CustomerDtos.Response> status(@AuthenticationPrincipal CurrentUser actor, @PathVariable UUID id,
                                                     @Valid @RequestBody CustomerDtos.StatusRequest request) {
        return ApiResponse.ok(customerService.setStatus(actor, id, request.status()));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Archive customer (historical deals are preserved)")
    public ResponseEntity<Void> archive(@AuthenticationPrincipal CurrentUser actor, @PathVariable UUID id) {
        customerService.archive(actor, id);
        return ResponseEntity.noContent().build();
    }
}
