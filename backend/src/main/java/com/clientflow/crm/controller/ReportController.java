package com.clientflow.crm.controller;

import com.clientflow.crm.dto.ApiResponse;
import com.clientflow.crm.dto.ReportDtos;
import com.clientflow.crm.enums.DealStage;
import com.clientflow.crm.enums.LeadSource;
import com.clientflow.crm.security.CurrentUser;
import com.clientflow.crm.service.ReportService;
import com.clientflow.crm.util.CsvResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/reports")
@RequiredArgsConstructor
@Tag(name = "Reports")
public class ReportController {

    private final ReportService reportService;

    @GetMapping("/sales")
    @Operation(summary = "Sales revenue, win rate, stage distribution and monthly trend")
    public ApiResponse<ReportDtos.SalesReport> sales(@AuthenticationPrincipal CurrentUser actor,
                                                     @RequestParam(required = false) String range,
                                                     @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                                     @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
                                                     @RequestParam(required = false) UUID assignedTo,
                                                     @RequestParam(required = false) LeadSource source,
                                                     @RequestParam(required = false) DealStage stage) {
        return ApiResponse.ok(reportService.sales(actor, range, from, to, assignedTo, source, stage));
    }

    @GetMapping("/sales/export")
    @Operation(summary = "Export monthly sales trend as CSV")
    public ResponseEntity<String> salesExport(@AuthenticationPrincipal CurrentUser actor,
                                              @RequestParam(required = false) String range,
                                              @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                              @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
                                              @RequestParam(required = false) UUID assignedTo,
                                              @RequestParam(required = false) LeadSource source,
                                              @RequestParam(required = false) DealStage stage) {
        return CsvResponse.of("sales-report.csv", reportService.salesCsv(actor, range, from, to, assignedTo, source, stage));
    }

    @GetMapping("/leads")
    @Operation(summary = "Lead volume, conversion rate and breakdowns by source and status")
    public ApiResponse<ReportDtos.LeadReport> leads(@AuthenticationPrincipal CurrentUser actor,
                                                    @RequestParam(required = false) String range,
                                                    @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                                    @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
                                                    @RequestParam(required = false) UUID assignedTo,
                                                    @RequestParam(required = false) LeadSource source) {
        return ApiResponse.ok(reportService.leads(actor, range, from, to, assignedTo, source));
    }

    @GetMapping("/leads/export")
    @Operation(summary = "Export lead source report as CSV")
    public ResponseEntity<String> leadsExport(@AuthenticationPrincipal CurrentUser actor,
                                              @RequestParam(required = false) String range,
                                              @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                              @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
                                              @RequestParam(required = false) UUID assignedTo,
                                              @RequestParam(required = false) LeadSource source) {
        return CsvResponse.of("lead-report.csv", reportService.leadsCsv(actor, range, from, to, assignedTo, source));
    }

    @GetMapping("/performance")
    @Operation(summary = "Sales representative performance (admins see the team; representatives see themselves)")
    public ApiResponse<List<ReportDtos.PerformanceRow>> performance(@AuthenticationPrincipal CurrentUser actor,
                                                                    @RequestParam(required = false) String range,
                                                                    @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                                                    @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return ApiResponse.ok(reportService.performance(actor, range, from, to));
    }

    @GetMapping("/performance/export")
    @Operation(summary = "Export performance report as CSV")
    public ResponseEntity<String> performanceExport(@AuthenticationPrincipal CurrentUser actor,
                                                    @RequestParam(required = false) String range,
                                                    @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                                    @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return CsvResponse.of("performance-report.csv", reportService.performanceCsv(actor, range, from, to));
    }
}
