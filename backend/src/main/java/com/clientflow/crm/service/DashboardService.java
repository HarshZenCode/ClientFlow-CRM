package com.clientflow.crm.service;

import com.clientflow.crm.dto.ActivityDtos;
import com.clientflow.crm.dto.CustomerDtos;
import com.clientflow.crm.dto.DashboardDtos;
import com.clientflow.crm.dto.ReportDtos;
import com.clientflow.crm.dto.TaskDtos;
import com.clientflow.crm.entity.Customer;
import com.clientflow.crm.entity.Deal;
import com.clientflow.crm.entity.Lead;
import com.clientflow.crm.entity.Task;
import com.clientflow.crm.enums.DealStage;
import com.clientflow.crm.enums.LeadSource;
import com.clientflow.crm.enums.LeadStatus;
import com.clientflow.crm.security.AccessPolicy;
import com.clientflow.crm.security.CurrentUser;
import com.clientflow.crm.util.DateRange;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;

@Service
@RequiredArgsConstructor
public class DashboardService {

    private final AccessPolicy access;
    private final ReportService reports;
    private final TaskService tasks;
    private final ActivityService activity;

    @Transactional(readOnly = true)
    public DashboardDtos.Summary summary(CurrentUser actor, String range, LocalDate from, LocalDate to) {
        DateRange.Period p = DateRange.resolve(range, from, to);
        LocalDate today = DateRange.today();
        List<Lead> leads = access.visibleLeads(actor);
        List<Deal> deals = access.visibleDeals(actor);
        List<Task> taskList = access.visibleTasks(actor);

        List<Lead> periodLeads = leads.stream().filter(l -> p.containsInstant(l.getCreatedAt())).toList();
        long convertedInPeriod = periodLeads.stream().filter(l -> l.getStatus() == LeadStatus.CONVERTED).count();
        Double conversionRate = periodLeads.isEmpty() ? null
                : BigDecimal.valueOf(convertedInPeriod).multiply(BigDecimal.valueOf(100))
                    .divide(BigDecimal.valueOf(periodLeads.size()), 1, RoundingMode.HALF_UP).doubleValue();

        List<Deal> won = deals.stream()
                .filter(d -> d.getStage() == DealStage.WON && p.contains(d.getActualCloseDate())).toList();
        long activeDeals = deals.stream().filter(d -> d.getStage().isOpen()).count();

        long totalCustomers = access.visibleCustomers(actor).stream()
                .filter(c -> p.containsInstant(c.getCreatedAt())).count();
        long pendingTasks = taskList.stream().filter(t -> t.getStatus().isOpen()).count();
        long overdueTasks = taskList.stream()
                .filter(t -> t.getStatus().isOpen() && t.getDueDate() != null && t.getDueDate().isBefore(today)).count();
        long overdueLeads = leads.stream()
                .filter(l -> !isClosedLead(l) && l.getNextFollowUpDate() != null && l.getNextFollowUpDate().isBefore(today))
                .count();

        DashboardDtos.Kpis kpis = new DashboardDtos.Kpis(periodLeads.size(), totalCustomers, activeDeals, won.size(),
                ReportService.sum(won), conversionRate, pendingTasks, overdueTasks + overdueLeads);
        return new DashboardDtos.Summary(p.range(), p.start(), p.end(), kpis, reports.performanceRows(actor, p));
    }

    @Transactional(readOnly = true)
    public List<ReportDtos.TrendPoint> revenue(CurrentUser actor, String range, LocalDate from, LocalDate to) {
        DateRange.Period p = DateRange.resolve(range, from, to);
        List<Deal> won = access.visibleDeals(actor).stream()
                .filter(d -> d.getStage() == DealStage.WON && p.contains(d.getActualCloseDate())).toList();
        List<Lead> leads = access.visibleLeads(actor).stream().filter(l -> p.containsInstant(l.getCreatedAt())).toList();
        return reports.trend(p, won, leads);
    }

    @Transactional(readOnly = true)
    public DashboardDtos.Pipeline pipeline(CurrentUser actor, String range, LocalDate from, LocalDate to) {
        DateRange.Period p = DateRange.resolve(range, from, to);
        List<Deal> deals = access.visibleDeals(actor);
        List<ReportDtos.StageStat> stages = Arrays.stream(DealStage.values())
                .map(s -> {
                    List<Deal> inStage = deals.stream().filter(d -> d.getStage() == s).toList();
                    return new ReportDtos.StageStat(s.name(), inStage.size(), ReportService.sum(inStage));
                }).toList();
        List<Lead> leads = access.visibleLeads(actor).stream().filter(l -> p.containsInstant(l.getCreatedAt())).toList();
        List<ReportDtos.Bucket> sources = Arrays.stream(LeadSource.values())
                .map(s -> {
                    List<Lead> bySource = leads.stream().filter(l -> l.getSource() == s).toList();
                    long converted = bySource.stream().filter(l -> l.getStatus() == LeadStatus.CONVERTED).count();
                    return new ReportDtos.Bucket(s.name(), bySource.size(), converted);
                }).toList();
        return new DashboardDtos.Pipeline(stages, sources);
    }

    @Transactional(readOnly = true)
    public DashboardDtos.Activities activities(CurrentUser actor) {
        List<ActivityDtos.Response> recent = activity.recent(actor, 10).data();
        List<TaskDtos.Response> upcoming = tasks.upcoming(actor, 7);
        List<CustomerDtos.Summary> customers = access.visibleCustomers(actor).stream()
                .sorted(Comparator.comparing(Customer::getCreatedAt).reversed())
                .limit(5).map(CustomerDtos.Summary::from).toList();
        return new DashboardDtos.Activities(recent, upcoming, customers);
    }

    private static boolean isClosedLead(Lead l) {
        return l.getStatus() == LeadStatus.CONVERTED || l.getStatus() == LeadStatus.LOST
                || l.getStatus() == LeadStatus.UNQUALIFIED;
    }
}
