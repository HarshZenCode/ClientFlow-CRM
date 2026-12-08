package com.clientflow.crm.controller;

import com.clientflow.crm.dto.ApiResponse;
import com.clientflow.crm.dto.DashboardDtos;
import com.clientflow.crm.dto.ReportDtos;
import com.clientflow.crm.security.CurrentUser;
import com.clientflow.crm.service.DashboardService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/v1/dashboard")
@RequiredArgsConstructor
@Tag(name = "Dashboard")
public class DashboardController {

    private final DashboardService dashboardService;

    @GetMapping("/summary")
    @Operation(summary = "KPI cards and sales performance for the selected period")
    public ApiResponse<DashboardDtos.Summary> summary(@AuthenticationPrincipal CurrentUser actor,
                                                      @RequestParam(required = false) String range,
                                                      @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                                      @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return ApiResponse.ok(dashboardService.summary(actor, range, from, to));
    }

    @GetMapping("/revenue")
    @Operation(summary = "Monthly booked revenue and lead conversion series")
    public ApiResponse<List<ReportDtos.TrendPoint>> revenue(@AuthenticationPrincipal CurrentUser actor,
                                                            @RequestParam(required = false) String range,
                                                            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                                            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return ApiResponse.ok(dashboardService.revenue(actor, range, from, to));
    }

    @GetMapping("/pipeline")
    @Operation(summary = "Pipeline stage totals and lead source breakdown")
    public ApiResponse<DashboardDtos.Pipeline> pipeline(@AuthenticationPrincipal CurrentUser actor,
                                                        @RequestParam(required = false) String range,
                                                        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                                        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return ApiResponse.ok(dashboardService.pipeline(actor, range, from, to));
    }

    @GetMapping("/activities")
    @Operation(summary = "Recent activities, upcoming tasks and recently added customers")
    public ApiResponse<DashboardDtos.Activities> activities(@AuthenticationPrincipal CurrentUser actor) {
        return ApiResponse.ok(dashboardService.activities(actor));
    }
}
