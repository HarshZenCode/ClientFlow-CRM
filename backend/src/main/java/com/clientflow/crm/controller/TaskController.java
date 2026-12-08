package com.clientflow.crm.controller;

import com.clientflow.crm.dto.ApiResponse;
import com.clientflow.crm.dto.PageResponse;
import com.clientflow.crm.dto.TaskDtos;
import com.clientflow.crm.enums.Priority;
import com.clientflow.crm.enums.TaskStatus;
import com.clientflow.crm.security.CurrentUser;
import com.clientflow.crm.service.TaskService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/tasks")
@RequiredArgsConstructor
@Tag(name = "Tasks")
public class TaskController {

    private final TaskService taskService;

    @GetMapping
    @Operation(summary = "List tasks with filters (overdue is computed from due date and status)")
    public PageResponse<TaskDtos.Response> list(@AuthenticationPrincipal CurrentUser actor,
                                                @RequestParam(required = false) String q,
                                                @RequestParam(required = false) TaskStatus status,
                                                @RequestParam(required = false) Priority priority,
                                                @RequestParam(required = false) UUID assignedTo,
                                                @RequestParam(required = false) Boolean overdue,
                                                @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dueFrom,
                                                @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dueTo,
                                                @RequestParam(defaultValue = "0") int page,
                                                @RequestParam(defaultValue = "10") int size,
                                                @RequestParam(required = false) String sort) {
        var query = new TaskDtos.ListQuery(q, status, priority, assignedTo, overdue, dueFrom, dueTo);
        return taskService.list(actor, query, page, size, sort);
    }

    @GetMapping("/upcoming")
    @Operation(summary = "Open tasks due within the next N days, including overdue")
    public ApiResponse<List<TaskDtos.Response>> upcoming(@AuthenticationPrincipal CurrentUser actor,
                                                         @RequestParam(defaultValue = "7") int days) {
        return ApiResponse.ok(taskService.upcoming(actor, days));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Create task")
    public ApiResponse<TaskDtos.Response> create(@AuthenticationPrincipal CurrentUser actor,
                                                 @Valid @RequestBody TaskDtos.CreateRequest request) {
        return ApiResponse.ok("Task created", taskService.create(actor, request));
    }

    @PatchMapping("/{id}")
    @Operation(summary = "Update task")
    public ApiResponse<TaskDtos.Response> update(@AuthenticationPrincipal CurrentUser actor, @PathVariable UUID id,
                                                 @Valid @RequestBody TaskDtos.UpdateRequest request) {
        return ApiResponse.ok("Task updated", taskService.update(actor, id, request));
    }

    @PatchMapping("/{id}/complete")
    @Operation(summary = "Mark task completed and record activity")
    public ApiResponse<TaskDtos.Response> complete(@AuthenticationPrincipal CurrentUser actor, @PathVariable UUID id) {
        return ApiResponse.ok("Task completed", taskService.complete(actor, id));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Archive task")
    public ResponseEntity<Void> archive(@AuthenticationPrincipal CurrentUser actor, @PathVariable UUID id) {
        taskService.archive(actor, id);
        return ResponseEntity.noContent().build();
    }
}
