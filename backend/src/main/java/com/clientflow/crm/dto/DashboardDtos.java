package com.clientflow.crm.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public final class DashboardDtos {

    private DashboardDtos() {}

    /**
     * KPI definitions:
     * totalLeads / totalCustomers: created within the selected period.
     * activeDeals: open deals (snapshot, not period-filtered).
     * wonDeals / revenue: deals marked WON with actual close date in the period (booked sales revenue).
     * conversionRate: leads created in the period that are CONVERTED, divided by leads created in the period.
     * pendingTasks: open tasks (snapshot). overdueFollowUps: overdue open tasks plus open leads whose follow-up date has passed.
     */
    public record Kpis(long totalLeads, long totalCustomers, long activeDeals, long wonDeals, BigDecimal revenue,
                       Double conversionRate, long pendingTasks, long overdueFollowUps) {}

    public record Summary(String range, LocalDate start, LocalDate end, Kpis kpis,
                          List<ReportDtos.PerformanceRow> performance) {}

    public record Pipeline(List<ReportDtos.StageStat> stages, List<ReportDtos.Bucket> leadSources) {}

    public record Activities(List<ActivityDtos.Response> recentActivities, List<TaskDtos.Response> upcomingTasks,
                             List<CustomerDtos.Summary> recentCustomers) {}
}
