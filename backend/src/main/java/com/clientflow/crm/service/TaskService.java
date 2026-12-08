package com.clientflow.crm.service;

import com.clientflow.crm.dto.PageResponse;
import com.clientflow.crm.dto.TaskDtos;
import com.clientflow.crm.entity.Customer;
import com.clientflow.crm.entity.Deal;
import com.clientflow.crm.entity.Lead;
import com.clientflow.crm.entity.Task;
import com.clientflow.crm.entity.User;
import com.clientflow.crm.enums.ActivityType;
import com.clientflow.crm.enums.Priority;
import com.clientflow.crm.enums.TaskStatus;
import com.clientflow.crm.exception.ApiException;
import com.clientflow.crm.repository.TaskRepository;
import com.clientflow.crm.security.AccessPolicy;
import com.clientflow.crm.security.CurrentUser;
import com.clientflow.crm.util.DateRange;
import com.clientflow.crm.util.Paging;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class TaskService {

    private static final Map<String, String> SORTS = Map.of("dueDate", "dueDate", "createdAt", "createdAt", "priority", "priority");

    private final TaskRepository tasks;
    private final UserService users;
    private final ActivityService activity;
    private final AccessPolicy access;

    @Transactional(readOnly = true)
    public PageResponse<TaskDtos.Response> list(CurrentUser actor, TaskDtos.ListQuery q, int page, int size, String sort) {
        Pageable pageable = Paging.of(page, size, sort == null ? "dueDate,asc" : sort, SORTS, "dueDate");
        return PageResponse.of(tasks.findAll(spec(actor, q), pageable), TaskDtos.Response::from);
    }

    /** Open tasks due within the next N days, including overdue ones, ordered by due date. */
    @Transactional(readOnly = true)
    public List<TaskDtos.Response> upcoming(CurrentUser actor, int days) {
        LocalDate horizon = DateRange.today().plusDays(Math.max(days, 1));
        return access.visibleTasks(actor).stream()
                .filter(t -> t.getStatus().isOpen() && t.getDueDate() != null && !t.getDueDate().isAfter(horizon))
                .sorted((a, b) -> a.getDueDate().compareTo(b.getDueDate()))
                .limit(50).map(TaskDtos.Response::from).toList();
    }

    @Transactional
    public TaskDtos.Response create(CurrentUser actor, TaskDtos.CreateRequest r) {
        Task task = new Task();
        task.setTitle(r.title().trim());
        task.setDescription(blankToNull(r.description()));
        task.setDueDate(r.dueDate());
        task.setPriority(r.priority() == null ? Priority.MEDIUM : r.priority());
        task.setStatus(TaskStatus.PENDING);
        applyLinks(actor, task, r.leadId(), r.customerId(), r.dealId());
        task.setAssignedTo(users.resolveAssignee(actor, r.assignedToId()));
        tasks.save(task);
        return TaskDtos.Response.from(task);
    }

    @Transactional
    public TaskDtos.Response update(CurrentUser actor, UUID id, TaskDtos.UpdateRequest r) {
        Task task = access.loadTask(actor, id);
        if (r.status() == TaskStatus.COMPLETED) {
            throw ApiException.badRequest("Use the complete endpoint to finish a task");
        }
        if (r.title() != null) task.setTitle(r.title().trim());
        if (r.description() != null) task.setDescription(blankToNull(r.description()));
        if (r.dueDate() != null) task.setDueDate(r.dueDate());
        if (r.priority() != null) task.setPriority(r.priority());
        if (r.status() != null) task.setStatus(r.status());
        if (r.assignedToId() != null) task.setAssignedTo(users.resolveAssignee(actor, r.assignedToId()));
        return TaskDtos.Response.from(task);
    }

    @Transactional
    public TaskDtos.Response complete(CurrentUser actor, UUID id) {
        Task task = access.loadTask(actor, id);
        if (task.getStatus() == TaskStatus.COMPLETED) {
            throw ApiException.conflict("This task is already completed");
        }
        if (task.getStatus() == TaskStatus.CANCELLED) {
            throw ApiException.conflict("Cancelled tasks cannot be completed");
        }
        task.setStatus(TaskStatus.COMPLETED);
        task.setCompletedAt(Instant.now());
        User actorUser = users.load(actor.id());
        activity.record(ActivityType.TASK_COMPLETED, "Task completed: " + task.getTitle(), null, actorUser,
                task.getLead(), task.getCustomer(), task.getDeal(), null);
        return TaskDtos.Response.from(task);
    }

    @Transactional
    public void archive(CurrentUser actor, UUID id) {
        access.loadTask(actor, id).setArchivedAt(Instant.now());
    }

    private void applyLinks(CurrentUser actor, Task task, UUID leadId, UUID customerId, UUID dealId) {
        Lead lead = leadId == null ? null : access.loadLead(actor, leadId);
        Customer customer = customerId == null ? null : access.loadCustomer(actor, customerId);
        Deal deal = dealId == null ? null : access.loadDeal(actor, dealId);
        task.setLead(lead);
        task.setCustomer(customer);
        task.setDeal(deal);
    }

    private Specification<Task> spec(CurrentUser actor, TaskDtos.ListQuery q) {
        return (root, criteria, cb) -> {
            List<Predicate> p = new ArrayList<>();
            if (!actor.isAdmin()) p.add(cb.equal(root.get("assignedTo").get("id"), actor.id()));
            p.add(cb.isNull(root.get("archivedAt")));
            if (q.q() != null && !q.q().isBlank()) {
                p.add(cb.like(cb.lower(root.get("title")), "%" + q.q().trim().toLowerCase(Locale.ROOT) + "%"));
            }
            if (q.status() != null) p.add(cb.equal(root.get("status"), q.status()));
            if (q.priority() != null) p.add(cb.equal(root.get("priority"), q.priority()));
            if (q.assignedTo() != null) p.add(cb.equal(root.get("assignedTo").get("id"), q.assignedTo()));
            if (q.dueFrom() != null) p.add(cb.greaterThanOrEqualTo(root.get("dueDate"), q.dueFrom()));
            if (q.dueTo() != null) p.add(cb.lessThanOrEqualTo(root.get("dueDate"), q.dueTo()));
            if (Boolean.TRUE.equals(q.overdue())) {
                p.add(root.get("status").in(TaskStatus.PENDING, TaskStatus.IN_PROGRESS));
                p.add(cb.lessThan(root.get("dueDate"), DateRange.today()));
            }
            return cb.and(p.toArray(new Predicate[0]));
        };
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
