package com.clientflow.crm.service;

import com.clientflow.crm.dto.ActivityDtos;
import com.clientflow.crm.dto.ApiResponse;
import com.clientflow.crm.entity.Activity;
import com.clientflow.crm.entity.Company;
import com.clientflow.crm.entity.Customer;
import com.clientflow.crm.entity.Deal;
import com.clientflow.crm.entity.Lead;
import com.clientflow.crm.entity.Note;
import com.clientflow.crm.entity.User;
import com.clientflow.crm.enums.ActivityType;
import com.clientflow.crm.exception.ApiException;
import com.clientflow.crm.repository.ActivityRepository;
import com.clientflow.crm.repository.NoteRepository;
import com.clientflow.crm.security.AccessPolicy;
import com.clientflow.crm.security.CurrentUser;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ActivityService {

    private static final int TIMELINE_LIMIT = 100;

    private final ActivityRepository activities;
    private final NoteRepository notes;
    private final AccessPolicy access;
    private final UserService users;

    /** Records a system-generated activity (conversion, assignment, stage change, task completion, ...). */
    public void record(ActivityType type, String title, String description, User actor,
                       Lead lead, Customer customer, Deal deal, Company company) {
        Activity activity = new Activity();
        activity.setType(type);
        activity.setTitle(title);
        activity.setDescription(description);
        activity.setPerformedBy(actor);
        activity.setLead(lead);
        activity.setCustomer(customer);
        activity.setDeal(deal);
        activity.setCompany(company);
        activity.setOccurredAt(Instant.now());
        activities.save(activity);
    }

    @Transactional
    public ActivityDtos.Response create(CurrentUser actor, ActivityDtos.CreateRequest request) {
        if (!request.type().isManual()) {
            throw ApiException.badRequest("This activity type is recorded automatically by the system");
        }
        Activity activity = new Activity();
        activity.setType(request.type());
        activity.setTitle(request.title().trim());
        activity.setDescription(request.description());
        activity.setPerformedBy(users.load(actor.id()));
        activity.setLead(request.leadId() == null ? null : access.loadLead(actor, request.leadId()));
        activity.setCustomer(request.customerId() == null ? null : access.loadCustomer(actor, request.customerId()));
        activity.setDeal(request.dealId() == null ? null : access.loadDeal(actor, request.dealId()));
        activity.setCompany(request.companyId() == null ? null : access.loadCompany(request.companyId()));
        activity.setOccurredAt(request.occurredAt() == null ? Instant.now() : request.occurredAt());
        return ActivityDtos.Response.from(activities.save(activity));
    }

    @Transactional(readOnly = true)
    public ApiResponse<List<ActivityDtos.Response>> recent(CurrentUser actor, int limit) {
        var pageable = PageRequest.of(0, Math.min(Math.max(limit, 1), 100));
        List<Activity> rows = actor.isAdmin()
                ? activities.findAllByOrderByOccurredAtDesc(pageable)
                : activities.findByPerformedByIdOrderByOccurredAtDesc(actor.id(), pageable);
        return ApiResponse.ok(rows.stream().map(ActivityDtos.Response::from).toList());
    }

    @Transactional(readOnly = true)
    public List<ActivityDtos.Response> timelineForLead(UUID leadId) {
        return activities.findByLeadIdOrderByOccurredAtDesc(leadId, PageRequest.of(0, TIMELINE_LIMIT))
                .stream().map(ActivityDtos.Response::from).toList();
    }

    @Transactional(readOnly = true)
    public List<ActivityDtos.Response> timelineForCustomer(UUID customerId) {
        return activities.findByCustomerIdOrderByOccurredAtDesc(customerId, PageRequest.of(0, TIMELINE_LIMIT))
                .stream().map(ActivityDtos.Response::from).toList();
    }

    @Transactional(readOnly = true)
    public List<ActivityDtos.Response> timelineForDeal(UUID dealId) {
        return activities.findByDealIdOrderByOccurredAtDesc(dealId, PageRequest.of(0, TIMELINE_LIMIT))
                .stream().map(ActivityDtos.Response::from).toList();
    }

    @Transactional(readOnly = true)
    public List<ActivityDtos.Response> timelineForCompany(UUID companyId) {
        return activities.findByCompanyIdOrderByOccurredAtDesc(companyId, PageRequest.of(0, TIMELINE_LIMIT))
                .stream().map(ActivityDtos.Response::from).toList();
    }

    @Transactional(readOnly = true)
    public List<ActivityDtos.NoteResponse> notesForLead(UUID leadId) {
        return notes.findByLeadIdOrderByCreatedAtDesc(leadId).stream().map(ActivityDtos.NoteResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public List<ActivityDtos.NoteResponse> notesForCustomer(UUID customerId) {
        return notes.findByCustomerIdOrderByCreatedAtDesc(customerId).stream().map(ActivityDtos.NoteResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public List<ActivityDtos.NoteResponse> notesForDeal(UUID dealId) {
        return notes.findByDealIdOrderByCreatedAtDesc(dealId).stream().map(ActivityDtos.NoteResponse::from).toList();
    }

    @Transactional
    public ActivityDtos.NoteResponse createNote(CurrentUser actor, ActivityDtos.NoteRequest request) {
        if (request.leadId() == null && request.customerId() == null && request.dealId() == null) {
            throw ApiException.badRequest("A note must be linked to a lead, customer or deal");
        }
        Note note = new Note();
        note.setContent(request.content().trim());
        note.setAuthor(users.load(actor.id()));
        note.setLead(request.leadId() == null ? null : access.loadLead(actor, request.leadId()));
        note.setCustomer(request.customerId() == null ? null : access.loadCustomer(actor, request.customerId()));
        note.setDeal(request.dealId() == null ? null : access.loadDeal(actor, request.dealId()));
        return ActivityDtos.NoteResponse.from(notes.save(note));
    }

    @Transactional
    public void deleteNote(CurrentUser actor, UUID noteId) {
        Note note = notes.findById(noteId).orElseThrow(() -> ApiException.notFound("Note not found"));
        if (!actor.isAdmin() && !note.getAuthor().getId().equals(actor.id())) {
            throw ApiException.forbidden("You can only delete notes you wrote");
        }
        notes.delete(note);
    }

    @Transactional(readOnly = true)
    public List<ActivityDtos.Response> timeline(CurrentUser actor, UUID leadId, UUID customerId, UUID dealId, UUID companyId) {
        if (leadId != null) { access.loadLead(actor, leadId); return timelineForLead(leadId); }
        if (customerId != null) { access.loadCustomer(actor, customerId); return timelineForCustomer(customerId); }
        if (dealId != null) { access.loadDeal(actor, dealId); return timelineForDeal(dealId); }
        if (companyId != null) { access.loadCompany(companyId); return timelineForCompany(companyId); }
        throw ApiException.badRequest("Provide one of leadId, customerId, dealId or companyId");
    }

    @Transactional(readOnly = true)
    public List<ActivityDtos.NoteResponse> notesFor(CurrentUser actor, UUID leadId, UUID customerId, UUID dealId) {
        if (leadId != null) { access.loadLead(actor, leadId); return notesForLead(leadId); }
        if (customerId != null) { access.loadCustomer(actor, customerId); return notesForCustomer(customerId); }
        if (dealId != null) { access.loadDeal(actor, dealId); return notesForDeal(dealId); }
        throw ApiException.badRequest("Provide one of leadId, customerId or dealId");
    }
}
