package com.clientflow.crm.service;

import com.clientflow.crm.dto.ReportDtos;
import com.clientflow.crm.entity.Deal;
import com.clientflow.crm.entity.Lead;
import com.clientflow.crm.entity.Task;
import com.clientflow.crm.entity.User;
import com.clientflow.crm.enums.DealStage;
import com.clientflow.crm.enums.LeadSource;
import com.clientflow.crm.enums.LeadStatus;
import com.clientflow.crm.enums.TaskStatus;
import com.clientflow.crm.repository.UserRepository;
import com.clientflow.crm.security.AccessPolicy;
import com.clientflow.crm.security.CurrentUser;
import com.clientflow.crm.util.CsvUtil;
import com.clientflow.crm.util.DateRange;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;

/**
 * Metric definitions:
 * - Won/lost counts and revenue: deals in the closed stage with actualCloseDate inside the period.
 * - Revenue = sum of amounts of WON deals (booked sales revenue; collected payments are not tracked).
 * - Win rate = won / (won + lost) for deals closed in the period.
 * - Average deal size = won revenue / won count.
 * - Open pipeline = amounts of currently open deals in the scope.
 * - Conversion rate = converted leads / leads created in the period.
 * - Stage distribution = current stage of deals created or closed in the period.
 */
@Service
@RequiredArgsConstructor
public class ReportService {

    private static final BigDecimal HUNDRED = BigDecimal.valueOf(100);

    private final AccessPolicy access;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public ReportDtos.SalesReport sales(CurrentUser actor, String range, LocalDate from, LocalDate to,
                                        UUID assignedTo, LeadSource source, DealStage stage) {
        DateRange.Period p = DateRange.resolve(range, from, to);
        List<Deal> scope = access.visibleDeals(actor).stream()
                .filter(d -> assignedTo == null || (d.getAssignedTo() != null && assignedTo.equals(d.getAssignedTo().getId())))
                .filter(d -> source == null || source == d.getSource())
                .filter(d -> stage == null || stage == d.getStage())
                .filter(d -> p.containsInstant(d.getCreatedAt()) || p.contains(d.getActualCloseDate()))
                .toList();
        List<Deal> won = scope.stream().filter(d -> d.getStage() == DealStage.WON && p.contains(d.getActualCloseDate())).toList();
        List<Deal> lost = scope.stream().filter(d -> d.getStage() == DealStage.LOST && p.contains(d.getActualCloseDate())).toList();
        BigDecimal wonRevenue = sum(won);
        BigDecimal openPipeline = sum(scope.stream().filter(d -> d.getStage().isOpen()).toList());
        Double winRate = won.size() + lost.size() == 0 ? null
                : BigDecimal.valueOf(won.size()).multiply(HUNDRED)
                    .divide(BigDecimal.valueOf(won.size() + lost.size()), 1, RoundingMode.HALF_UP).doubleValue();
        BigDecimal average = won.isEmpty() ? null
                : wonRevenue.divide(BigDecimal.valueOf(won.size()), 2, RoundingMode.HALF_UP);
        List<ReportDtos.StageStat> distribution = Arrays.stream(DealStage.values())
                .map(s -> new ReportDtos.StageStat(s.name(), scope.stream().filter(d -> d.getStage() == s).count(),
                        sum(scope.stream().filter(d -> d.getStage() == s).toList())))
                .toList();
        return new ReportDtos.SalesReport(p.range(), p.start(), p.end(), won.size(), lost.size(), wonRevenue,
                openPipeline, winRate, average, distribution, trend(p, won, List.of()));
    }

    @Transactional(readOnly = true)
    public ReportDtos.LeadReport leads(CurrentUser actor, String range, LocalDate from, LocalDate to,
                                       UUID assignedTo, LeadSource source) {
        DateRange.Period p = DateRange.resolve(range, from, to);
        List<Lead> leads = leadsInPeriod(actor, p, assignedTo, source);
        long converted = leads.stream().filter(l -> l.getStatus() == LeadStatus.CONVERTED).count();
        Double rate = leads.isEmpty() ? null
                : BigDecimal.valueOf(converted).multiply(HUNDRED)
                    .divide(BigDecimal.valueOf(leads.size()), 1, RoundingMode.HALF_UP).doubleValue();
        List<ReportDtos.Bucket> bySource = Arrays.stream(LeadSource.values())
                .map(s -> bucket(s.name(), leads.stream().filter(l -> l.getSource() == s).toList()))
                .toList();
        List<ReportDtos.Bucket> byStatus = Arrays.stream(LeadStatus.values())
                .map(s -> bucketStatus(s, leads))
                .toList();
        return new ReportDtos.LeadReport(p.range(), p.start(), p.end(), leads.size(), converted, rate, bySource, byStatus);
    }

    @Transactional(readOnly = true)
    public List<ReportDtos.PerformanceRow> performance(CurrentUser actor, String range, LocalDate from, LocalDate to) {
        DateRange.Period p = DateRange.resolve(range, from, to);
        return performanceRows(actor, p);
    }

    @Transactional(readOnly = true)
    public List<ReportDtos.PerformanceRow> performanceRows(CurrentUser actor, DateRange.Period p) {
        List<User> people = actor.isAdmin()
                ? userRepository.findByActiveTrueOrderByFullNameAsc()
                : userRepository.findById(actor.id()).stream().toList();
        List<Lead> leads = access.visibleLeads(actor);
        List<Deal> deals = access.visibleDeals(actor);
        List<Task> tasks = access.visibleTasks(actor);
        return people.stream().map(user -> {
            List<Deal> userDeals = deals.stream().filter(d -> sameUser(d.getAssignedTo(), user)).toList();
            List<Deal> wonInPeriod = userDeals.stream()
                    .filter(d -> d.getStage() == DealStage.WON && p.contains(d.getActualCloseDate())).toList();
            long leadsAssigned = leads.stream()
                    .filter(l -> sameUser(l.getAssignedTo(), user) && p.containsInstant(l.getCreatedAt())).count();
            long completed = tasks.stream()
                    .filter(t -> sameUser(t.getAssignedTo(), user) && t.getStatus() == TaskStatus.COMPLETED
                            && p.containsInstant(t.getCompletedAt())).count();
            long openDeals = userDeals.stream().filter(d -> d.getStage().isOpen()).count();
            return new ReportDtos.PerformanceRow(user.getId(), user.getFullName(), user.getRole(), leadsAssigned,
                    wonInPeriod.size(), sum(wonInPeriod), openDeals, completed);
        }).toList();
    }

    /** Monthly booked revenue and lead funnel for every month touched by the period. */
    public List<ReportDtos.TrendPoint> trend(DateRange.Period p, List<Deal> wonDeals, List<Lead> leads) {
        List<ReportDtos.TrendPoint> points = new ArrayList<>();
        YearMonth cursor = YearMonth.from(p.start());
        YearMonth last = YearMonth.from(p.end());
        while (!cursor.isAfter(last)) {
            YearMonth month = cursor;
            List<Deal> monthWon = wonDeals.stream()
                    .filter(d -> d.getActualCloseDate() != null && YearMonth.from(d.getActualCloseDate()).equals(month)).toList();
            List<Lead> monthLeads = leads.stream()
                    .filter(l -> l.getCreatedAt() != null && DateRange.toDate(l.getCreatedAt()) != null
                            && YearMonth.from(DateRange.toDate(l.getCreatedAt())).equals(month)).toList();
            long converted = monthLeads.stream().filter(l -> l.getStatus() == LeadStatus.CONVERTED).count();
            points.add(new ReportDtos.TrendPoint(month.toString(), sum(monthWon), monthWon.size(),
                    monthLeads.size(), converted));
            cursor = cursor.plusMonths(1);
        }
        return points;
    }

    @Transactional(readOnly = true)
    public String salesCsv(CurrentUser actor, String range, LocalDate from, LocalDate to,
                           UUID assignedTo, LeadSource source, DealStage stage) {
        ReportDtos.SalesReport report = sales(actor, range, from, to, assignedTo, source, stage);
        List<List<String>> rows = report.trend().stream()
                .map(t -> Arrays.asList(t.month(), t.revenue().toPlainString(), String.valueOf(t.wonDeals())))
                .toList();
        return CsvUtil.build(List.of("Month", "Booked Revenue", "Won Deals"), rows);
    }

    @Transactional(readOnly = true)
    public String leadsCsv(CurrentUser actor, String range, LocalDate from, LocalDate to, UUID assignedTo, LeadSource source) {
        ReportDtos.LeadReport report = leads(actor, range, from, to, assignedTo, source);
        List<List<String>> rows = report.bySource().stream()
                .map(b -> Arrays.asList(b.label(), String.valueOf(b.count()), String.valueOf(b.converted())))
                .toList();
        return CsvUtil.build(List.of("Source", "Leads", "Converted"), rows);
    }

    @Transactional(readOnly = true)
    public String performanceCsv(CurrentUser actor, String range, LocalDate from, LocalDate to) {
        List<List<String>> rows = performance(actor, range, from, to).stream()
                .map(r -> Arrays.asList(r.name(), r.role().name(), String.valueOf(r.leadsAssigned()),
                        String.valueOf(r.dealsWon()), r.revenue().toPlainString(), String.valueOf(r.openDeals()),
                        String.valueOf(r.tasksCompleted())))
                .toList();
        return CsvUtil.build(List.of("Name", "Role", "Leads Assigned", "Deals Won", "Revenue", "Open Deals",
                "Tasks Completed"), rows);
    }

    private List<Lead> leadsInPeriod(CurrentUser actor, DateRange.Period p, UUID assignedTo, LeadSource source) {
        return access.visibleLeads(actor).stream()
                .filter(l -> p.containsInstant(l.getCreatedAt()))
                .filter(l -> assignedTo == null || (l.getAssignedTo() != null && assignedTo.equals(l.getAssignedTo().getId())))
                .filter(l -> source == null || source == l.getSource())
                .toList();
    }

    private static ReportDtos.Bucket bucket(String label, List<Lead> leads) {
        long converted = leads.stream().filter(l -> l.getStatus() == LeadStatus.CONVERTED).count();
        return new ReportDtos.Bucket(label, leads.size(), converted);
    }

    private static ReportDtos.Bucket bucketStatus(LeadStatus status, List<Lead> leads) {
        long count = leads.stream().filter(l -> l.getStatus() == status).count();
        return new ReportDtos.Bucket(status.name(), count, status == LeadStatus.CONVERTED ? count : 0);
    }

    static BigDecimal sum(List<Deal> deals) {
        return deals.stream().map(Deal::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private static boolean sameUser(User owner, User user) {
        return owner != null && owner.getId().equals(user.getId());
    }
}
