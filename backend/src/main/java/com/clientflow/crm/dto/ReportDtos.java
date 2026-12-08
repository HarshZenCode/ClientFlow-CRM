package com.clientflow.crm.dto;

import com.clientflow.crm.enums.Role;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public final class ReportDtos {

    private ReportDtos() {}

    public record Bucket(String label, long count, long converted) {}

    public record StageStat(String stage, long count, BigDecimal amount) {}

    public record TrendPoint(String month, BigDecimal revenue, long wonDeals, long leadsCreated, long leadsConverted) {}

    public record SalesReport(String range, LocalDate start, LocalDate end, long wonCount, long lostCount,
                              BigDecimal wonRevenue, BigDecimal openPipelineValue, Double winRate,
                              BigDecimal averageDealSize, List<StageStat> stageDistribution, List<TrendPoint> trend) {}

    public record LeadReport(String range, LocalDate start, LocalDate end, long total, long converted,
                             Double conversionRate, List<Bucket> bySource, List<Bucket> byStatus) {}

    public record PerformanceRow(UUID userId, String name, Role role, long leadsAssigned, long dealsWon,
                                 BigDecimal revenue, long openDeals, long tasksCompleted) {}
}
