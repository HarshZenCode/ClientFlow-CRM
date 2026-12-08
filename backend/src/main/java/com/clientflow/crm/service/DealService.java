package com.clientflow.crm.service;

import com.clientflow.crm.dto.DealDtos;
import com.clientflow.crm.dto.PageResponse;
import com.clientflow.crm.entity.Company;
import com.clientflow.crm.entity.Customer;
import com.clientflow.crm.entity.Deal;
import com.clientflow.crm.entity.User;
import com.clientflow.crm.enums.ActivityType;
import com.clientflow.crm.enums.DealStage;
import com.clientflow.crm.enums.Priority;
import com.clientflow.crm.exception.ApiException;
import com.clientflow.crm.repository.DealRepository;
import com.clientflow.crm.security.AccessPolicy;
import com.clientflow.crm.security.CurrentUser;
import com.clientflow.crm.util.DateRange;
import com.clientflow.crm.util.Paging;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class DealService {

    private static final Map<String, String> SORTS = Map.of(
            "createdAt", "createdAt", "updatedAt", "updatedAt", "amount", "amount", "expectedCloseDate", "expectedCloseDate");

    private final DealRepository deals;
    private final UserService users;
    private final ActivityService activity;
    private final AccessPolicy access;

    @Transactional(readOnly = true)
    public PageResponse<DealDtos.Summary> list(CurrentUser actor, DealDtos.ListQuery q, int page, int size, String sort) {
        Pageable pageable = Paging.of(page, size, sort, SORTS, "createdAt");
        return PageResponse.of(deals.findAll(spec(actor, q), pageable), DealDtos.Summary::from);
    }

    /** Kanban board: deals grouped by stage. Column totals sum deal amounts, never floating point. */
    @Transactional(readOnly = true)
    public DealDtos.Board board(CurrentUser actor, DealDtos.ListQuery q) {
        List<Deal> visible = access.visibleDeals(actor).stream().filter(d -> matches(d, q)).toList();
        List<DealDtos.Column> columns = Arrays.stream(DealStage.values()).map(stage -> {
            List<Deal> inStage = visible.stream().filter(d -> d.getStage() == stage)
                    .sorted(Comparator.comparing(Deal::getUpdatedAt).reversed()).toList();
            BigDecimal total = inStage.stream().map(Deal::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
            return new DealDtos.Column(stage, inStage.size(), total,
                    inStage.stream().limit(100).map(DealDtos.Summary::from).toList());
        }).toList();
        return new DealDtos.Board(columns);
    }

    @Transactional(readOnly = true)
    public DealDtos.Detail detail(CurrentUser actor, UUID id) {
        Deal deal = access.loadDeal(actor, id);
        return new DealDtos.Detail(DealDtos.Summary.from(deal), deal.getDescription(), deal.getLostReason(),
                deal.getActualCloseDate(), activity.timelineForDeal(id), activity.notesForDeal(id));
    }

    @Transactional
    public DealDtos.Summary create(CurrentUser actor, DealDtos.CreateRequest r) {
        Deal deal = new Deal();
        deal.setTitle(r.title().trim());
        deal.setAmount(r.amount().setScale(2, RoundingMode.HALF_UP));
        DealStage stage = r.stage() == null ? DealStage.NEW_OPPORTUNITY : r.stage();
        if (!stage.isOpen()) {
            throw ApiException.badRequest("New deals must start in an open stage. Use the stage endpoint to close a deal.");
        }
        deal.setStage(stage);
        deal.setProbability(r.probability() != null ? r.probability() : stage.getDefaultProbability());
        deal.setPriority(r.priority() == null ? Priority.MEDIUM : r.priority());
        deal.setSource(r.source());
        deal.setExpectedCloseDate(r.expectedCloseDate());
        deal.setDescription(blankToNull(r.description()));
        applyRelations(actor, deal, r.customerId(), r.companyId());
        deal.setAssignedTo(users.resolveAssignee(actor, r.assignedToId()));
        deals.save(deal);
        return DealDtos.Summary.from(deal);
    }

    @Transactional
    public DealDtos.Summary update(CurrentUser actor, UUID id, DealDtos.UpdateRequest r) {
        Deal deal = access.loadDeal(actor, id);
        if (deal.getStage().isOpen() == false) {
            throw ApiException.conflict("Closed deals cannot be edited");
        }
        if (r.title() != null) deal.setTitle(r.title().trim());
        if (r.amount() != null) deal.setAmount(r.amount().setScale(2, RoundingMode.HALF_UP));
        if (r.probability() != null) deal.setProbability(r.probability());
        if (r.expectedCloseDate() != null) deal.setExpectedCloseDate(r.expectedCloseDate());
        if (r.description() != null) deal.setDescription(blankToNull(r.description()));
        if (r.priority() != null) deal.setPriority(r.priority());
        if (r.source() != null) deal.setSource(r.source());
        applyRelations(actor, deal, r.customerId(), r.companyId());
        if (r.assignedToId() != null) {
            deal.setAssignedTo(users.resolveAssignee(actor, r.assignedToId()));
        }
        return DealDtos.Summary.from(deal);
    }

    /**
     * Moves a deal to another stage. WON and LOST are terminal; LOST requires a reason. The change and
     * the STAGE_CHANGE activity are committed in one transaction.
     */
    @Transactional
    public DealDtos.Summary changeStage(CurrentUser actor, UUID id, DealDtos.StageRequest request) {
        Deal deal = access.loadDeal(actor, id);
        DealStage target = request.stage();
        DealStage previous = deal.getStage();
        if (previous == target) {
            throw ApiException.badRequest("The deal is already in this stage");
        }
        if (!previous.canTransitionTo(target)) {
            throw ApiException.conflict("A deal in " + previous + " stage cannot move to " + target);
        }
        if (target == DealStage.LOST && (request.lostReason() == null || request.lostReason().isBlank())) {
            throw ApiException.badRequest("A reason is required when marking a deal as lost");
        }
        deal.setStage(target);
        LocalDate today = DateRange.today();
        switch (target) {
            case WON -> {
                deal.setProbability(100);
                deal.setActualCloseDate(today);
                deal.setLostReason(null);
            }
            case LOST -> {
                deal.setProbability(0);
                deal.setActualCloseDate(today);
                deal.setLostReason(request.lostReason().trim());
            }
            default -> {
                deal.setProbability(target.getDefaultProbability());
                deal.setActualCloseDate(null);
                deal.setLostReason(null);
            }
        }
        activity.record(ActivityType.STAGE_CHANGE,
                "Deal stage changed from " + label(previous) + " to " + label(target),
                target == DealStage.LOST ? request.lostReason().trim() : null,
                users.load(actor.id()), null, deal.getCustomer(), deal, deal.getCompany());
        return DealDtos.Summary.from(deal);
    }

    private void applyRelations(CurrentUser actor, Deal deal, UUID customerId, UUID companyId) {
        if (customerId != null) {
            Customer customer = access.loadCustomer(actor, customerId);
            deal.setCustomer(customer);
        }
        if (companyId != null) {
            Company company = access.loadCompany(companyId);
            deal.setCompany(company);
        }
    }

    private boolean matches(Deal d, DealDtos.ListQuery q) {
        if (q.q() != null && !q.q().isBlank()
                && !d.getTitle().toLowerCase(Locale.ROOT).contains(q.q().trim().toLowerCase(Locale.ROOT))) return false;
        if (q.assignedTo() != null && (d.getAssignedTo() == null || !q.assignedTo().equals(d.getAssignedTo().getId()))) return false;
        if (q.customerId() != null && (d.getCustomer() == null || !q.customerId().equals(d.getCustomer().getId()))) return false;
        if (q.companyId() != null && (d.getCompany() == null || !q.companyId().equals(d.getCompany().getId()))) return false;
        return q.priority() == null || q.priority() == d.getPriority();
    }

    private Specification<Deal> spec(CurrentUser actor, DealDtos.ListQuery q) {
        return (root, criteria, cb) -> {
            List<Predicate> p = new ArrayList<>();
            if (!actor.isAdmin()) p.add(cb.equal(root.get("assignedTo").get("id"), actor.id()));
            if (q.q() != null && !q.q().isBlank()) {
                p.add(cb.like(cb.lower(root.get("title")), "%" + q.q().trim().toLowerCase(Locale.ROOT) + "%"));
            }
            if (q.stage() != null) p.add(cb.equal(root.get("stage"), q.stage()));
            if (q.priority() != null) p.add(cb.equal(root.get("priority"), q.priority()));
            if (q.assignedTo() != null) p.add(cb.equal(root.get("assignedTo").get("id"), q.assignedTo()));
            if (q.customerId() != null) p.add(cb.equal(root.get("customer").get("id"), q.customerId()));
            if (q.companyId() != null) p.add(cb.equal(root.get("company").get("id"), q.companyId()));
            return cb.and(p.toArray(new Predicate[0]));
        };
    }

    private static String label(DealStage stage) {
        return stage.name().replace('_', ' ');
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
