package com.clientflow.crm.service;

import com.clientflow.crm.dto.AdminDtos;
import com.clientflow.crm.dto.InquiryDtos;
import com.clientflow.crm.dto.LeadDtos;
import com.clientflow.crm.dto.NamedRef;
import com.clientflow.crm.dto.PageResponse;
import com.clientflow.crm.dto.UserDtos;
import com.clientflow.crm.entity.Lead;
import com.clientflow.crm.entity.LeadCall;
import com.clientflow.crm.entity.User;
import com.clientflow.crm.enums.ActivityType;
import com.clientflow.crm.enums.CallOutcome;
import com.clientflow.crm.enums.LeadSource;
import com.clientflow.crm.enums.LeadStatus;
import com.clientflow.crm.enums.Priority;
import com.clientflow.crm.exception.ApiException;
import com.clientflow.crm.repository.CustomerRepository;
import com.clientflow.crm.repository.LeadCallRepository;
import com.clientflow.crm.repository.LeadRepository;
import com.clientflow.crm.repository.UserRepository;
import com.clientflow.crm.security.AccessPolicy;
import com.clientflow.crm.security.CurrentUser;
import com.clientflow.crm.util.DateRange;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

/** Website enquiries (public) and the admin console built on top of them. */
@Service
@RequiredArgsConstructor
public class InquiryService {

    private static final int MONTHS = 6;
    private static final String NEW = "NEW";
    private static final String ASSIGNED = "ASSIGNED";
    private static final String CONNECTED = "CONNECTED";
    private static final String NOT_CONNECTED = "NOT_CONNECTED";
    private static final String CONVERTED = "CONVERTED";
    private static final String LOST = "LOST";
    private static final String UNQUALIFIED = "UNQUALIFIED";
    private static final List<String> STAGE_ORDER = List.of(NEW, ASSIGNED, CONNECTED, NOT_CONNECTED, CONVERTED, LOST, UNQUALIFIED);

    private record CallIndex(Map<UUID, LeadCall> latest, Map<UUID, Long> counts) {}

    private final LeadRepository leads;
    private final LeadCallRepository calls;
    private final CustomerRepository customers;
    private final UserRepository users;
    private final UserService userService;
    private final ActivityService activity;
    private final AccessPolicy access;

    // ----- Public website -----

    @Transactional
    public void submitPublic(InquiryDtos.SubmitRequest r) {
        // Honeypot: bots that fill the hidden field are silently accepted and ignored.
        if (r.website() != null && !r.website().isBlank()) {
            return;
        }
        String[] parts = r.name().trim().split("\\s+", 2);
        String first = parts[0];
        String last = parts.length > 1 ? parts[1] : "(not given)";
        if (first.length() > 80 || last.length() > 80) {
            throw ApiException.badRequest("Name is too long");
        }
        Lead lead = new Lead();
        lead.setFirstName(first);
        lead.setLastName(last);
        lead.setEmail(r.email().trim().toLowerCase(Locale.ROOT));
        lead.setPhone(blank(r.phone()));
        lead.setCompanyName(blank(r.company()));
        lead.setSource(LeadSource.WEBSITE);
        lead.setStatus(LeadStatus.NEW);
        lead.setPriority(Priority.MEDIUM);
        lead.setTopic(r.topic().trim());
        lead.setMessage(r.message().trim());
        leads.save(lead);
    }

    @Transactional(readOnly = true)
    public InquiryDtos.Stats publicStats() {
        CallIndex idx = callIndex();
        List<Lead> website = leads.findByArchivedAtIsNull().stream()
                .filter(l -> l.getSource() == LeadSource.WEBSITE).toList();
        Map<String, Long> stages = website.stream()
                .collect(Collectors.groupingBy(l -> stageOf(l, idx), Collectors.counting()));
        YearMonth thisMonth = YearMonth.from(DateRange.today());
        long newThisMonth = website.stream().filter(l -> inMonth(l.getCreatedAt(), thisMonth)).count();
        List<InquiryDtos.Bucket> topics = website.stream()
                .collect(Collectors.groupingBy(l -> l.getTopic() == null ? "GENERAL" : l.getTopic(), Collectors.counting()))
                .entrySet().stream()
                .sorted((a, b) -> Long.compare(b.getValue(), a.getValue()))
                .limit(6)
                .map(e -> new InquiryDtos.Bucket(e.getKey(), e.getValue()))
                .toList();
        return new InquiryDtos.Stats(website.size(), stages.getOrDefault(CONNECTED, 0L),
                stages.getOrDefault(NOT_CONNECTED, 0L), newThisMonth,
                monthlySeries(website, idx), topics, Instant.now());
    }

    // ----- Admin console -----

    @Transactional(readOnly = true)
    public AdminDtos.Overview overview(CurrentUser actor) {
        access.requireAdmin(actor);
        CallIndex idx = callIndex();
        List<Lead> active = leads.findByArchivedAtIsNull();
        List<AdminDtos.Row> rows = active.stream()
                .sorted(Comparator.comparing(Lead::getCreatedAt).reversed())
                .map(l -> toRow(l, idx))
                .toList();
        LocalDate today = DateRange.today();
        long inquiriesToday = active.stream().filter(l -> today.equals(DateRange.toDate(l.getCreatedAt()))).count();
        List<User> all = users.findAll();
        List<UserDtos.Response> latest = all.stream()
                .sorted(Comparator.comparing(User::getCreatedAt).reversed())
                .limit(8).map(UserDtos.Response::from).toList();
        List<AdminDtos.Row> followUps = rows.stream()
                .filter(AdminDtos.Row::followUpOpen)
                .sorted(Comparator.comparing(AdminDtos.Row::followUpDate))
                .limit(8).toList();
        return new AdminDtos.Overview(
                Instant.now(),
                rows.size(),
                tally(rows, NEW),
                tally(rows, ASSIGNED),
                tally(rows, CONNECTED),
                tally(rows, NOT_CONNECTED),
                rows.stream().filter(AdminDtos.Row::followUpOpen).count(),
                tally(rows, CONVERTED),
                customers.findByArchivedAtIsNull().size(),
                all.size(),
                all.stream().filter(User::isActive).count(),
                inquiriesToday,
                monthlySeries(active, idx),
                stageBuckets(rows),
                sourceBuckets(active),
                rows.stream().limit(8).toList(),
                followUps,
                latest);
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminDtos.Row> inquiries(CurrentUser actor, String stage, String q, int page, int size) {
        access.requireAdmin(actor);
        CallIndex idx = callIndex();
        String term = q == null ? "" : q.trim().toLowerCase(Locale.ROOT);
        String filter = stage == null ? "" : stage.trim().toUpperCase(Locale.ROOT);
        List<AdminDtos.Row> rows = leads.findByArchivedAtIsNull().stream()
                .sorted(Comparator.comparing(Lead::getCreatedAt).reversed())
                .map(l -> toRow(l, idx))
                .filter(r -> matchesStage(r, filter))
                .filter(r -> term.isEmpty() || contains(term, r.name(), r.email(), r.phone(), r.company(), r.topic()))
                .toList();
        int safeSize = Math.min(Math.max(size, 1), 100);
        int safePage = Math.max(page, 0);
        int from = Math.min(safePage * safeSize, rows.size());
        int to = Math.min(from + safeSize, rows.size());
        int totalPages = (int) Math.ceil(rows.size() / (double) safeSize);
        return new PageResponse<>(true, rows.subList(from, to),
                new PageResponse.PageMeta(safePage, safeSize, rows.size(), totalPages));
    }

    @Transactional
    public AdminDtos.Row logCall(CurrentUser actor, UUID id, AdminDtos.CallRequest r) {
        access.requireAdmin(actor);
        Lead lead = activeLead(id);
        if (lead.getStatus() == LeadStatus.CONVERTED || lead.getStatus() == LeadStatus.LOST) {
            throw ApiException.badRequest("Closed inquiries cannot take new calls");
        }
        User caller = userService.load(actor.id());
        LeadCall call = new LeadCall();
        call.setLead(lead);
        call.setPerformedBy(caller);
        call.setOutcome(r.outcome());
        call.setNotes(blank(r.notes()));
        call.setFollowUpDate(r.followUpDate());
        call.setCalledAt(Instant.now());
        calls.save(call);
        if (r.outcome() == CallOutcome.CONNECTED && lead.getStatus() == LeadStatus.NEW) {
            lead.setStatus(LeadStatus.CONTACTED);
        }
        if (r.followUpDate() != null) {
            lead.setNextFollowUpDate(r.followUpDate());
        }
        activity.record(ActivityType.CALL,
                "Call " + (r.outcome() == CallOutcome.CONNECTED ? "connected" : "not connected"),
                blank(r.notes()), caller, lead, null, null, null);
        return toRow(lead, callIndex());
    }

    @Transactional
    public AdminDtos.Row assign(CurrentUser actor, UUID id, LeadDtos.AssignRequest r) {
        access.requireAdmin(actor);
        Lead lead = activeLead(id);
        User assignee = r.assignedToId() == null ? null : userService.loadActive(r.assignedToId());
        lead.setAssignedTo(assignee);
        activity.record(ActivityType.ASSIGNMENT,
                "Inquiry assigned to " + (assignee == null ? "no one" : assignee.getFullName()),
                null, userService.load(actor.id()), lead, null, null, null);
        return toRow(lead, callIndex());
    }

    // ----- Helpers -----

    private Lead activeLead(UUID id) {
        return leads.findById(id).filter(l -> l.getArchivedAt() == null)
                .orElseThrow(() -> ApiException.notFound("Inquiry not found"));
    }

    private CallIndex callIndex() {
        Map<UUID, LeadCall> latest = new HashMap<>();
        Map<UUID, Long> counts = new HashMap<>();
        for (LeadCall c : calls.findAllByOrderByCalledAtDesc()) {
            UUID leadId = c.getLead().getId();
            latest.putIfAbsent(leadId, c);
            counts.merge(leadId, 1L, Long::sum);
        }
        return new CallIndex(latest, counts);
    }

    /** Stage shown to the team: closed lead states first, then the latest call outcome, then assignment. */
    private String stageOf(Lead l, CallIndex idx) {
        if (l.getStatus() == LeadStatus.CONVERTED) return CONVERTED;
        if (l.getStatus() == LeadStatus.LOST) return LOST;
        if (l.getStatus() == LeadStatus.UNQUALIFIED) return UNQUALIFIED;
        LeadCall last = idx.latest().get(l.getId());
        if (last != null) return last.getOutcome().name();
        return l.getAssignedTo() != null ? ASSIGNED : NEW;
    }

    private static boolean followUpOpen(Lead l) {
        return l.getNextFollowUpDate() != null
                && l.getStatus() != LeadStatus.CONVERTED
                && l.getStatus() != LeadStatus.LOST
                && l.getStatus() != LeadStatus.UNQUALIFIED;
    }

    private AdminDtos.Row toRow(Lead l, CallIndex idx) {
        LeadCall last = idx.latest().get(l.getId());
        return new AdminDtos.Row(
                l.getId(),
                l.getFirstName() + " " + l.getLastName(),
                l.getEmail(),
                l.getPhone(),
                l.getCompanyName(),
                l.getTopic(),
                l.getMessage(),
                l.getSource().name(),
                l.getCreatedAt(),
                NamedRef.of(l.getAssignedTo()),
                stageOf(l, idx),
                l.getStatus().name(),
                last == null ? null : last.getOutcome().name(),
                last == null ? null : last.getCalledAt(),
                idx.counts().getOrDefault(l.getId(), 0L),
                l.getNextFollowUpDate(),
                followUpOpen(l));
    }

    private static boolean matchesStage(AdminDtos.Row r, String filter) {
        if (filter.isEmpty()) return true;
        if ("FOLLOW_UP".equals(filter)) return r.followUpOpen();
        return filter.equals(r.stage());
    }

    private static long tally(List<AdminDtos.Row> rows, String stage) {
        return rows.stream().filter(r -> stage.equals(r.stage())).count();
    }

    private static List<InquiryDtos.Bucket> stageBuckets(List<AdminDtos.Row> rows) {
        return STAGE_ORDER.stream().map(s -> new InquiryDtos.Bucket(s, tally(rows, s))).toList();
    }

    private static List<InquiryDtos.Bucket> sourceBuckets(List<Lead> active) {
        Map<String, Long> counts = active.stream()
                .collect(Collectors.groupingBy(l -> l.getSource().name(), Collectors.counting()));
        return counts.entrySet().stream()
                .sorted((a, b) -> Long.compare(b.getValue(), a.getValue()))
                .map(e -> new InquiryDtos.Bucket(e.getKey(), e.getValue()))
                .toList();
    }

    private List<InquiryDtos.Series> monthlySeries(List<Lead> list, CallIndex idx) {
        YearMonth now = YearMonth.from(DateRange.today());
        List<InquiryDtos.Series> out = new ArrayList<>();
        for (int i = MONTHS - 1; i >= 0; i--) {
            YearMonth month = now.minusMonths(i);
            long inquiries = 0;
            long connected = 0;
            for (Lead l : list) {
                if (inMonth(l.getCreatedAt(), month)) {
                    inquiries++;
                    if (CONNECTED.equals(stageOf(l, idx))) connected++;
                }
            }
            out.add(new InquiryDtos.Series(month.toString(), inquiries, connected));
        }
        return out;
    }

    private static boolean inMonth(Instant at, YearMonth month) {
        LocalDate d = DateRange.toDate(at);
        return d != null && YearMonth.from(d).equals(month);
    }

    private static boolean contains(String term, String... fields) {
        for (String f : fields) {
            if (f != null && f.toLowerCase(Locale.ROOT).contains(term)) return true;
        }
        return false;
    }

    private static String blank(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
