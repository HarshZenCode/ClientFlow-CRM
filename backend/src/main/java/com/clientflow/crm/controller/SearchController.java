package com.clientflow.crm.controller;

import com.clientflow.crm.dto.ApiResponse;
import com.clientflow.crm.dto.SearchDtos;
import com.clientflow.crm.security.CurrentUser;
import com.clientflow.crm.service.SearchService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/search")
@RequiredArgsConstructor
@Tag(name = "Search")
public class SearchController {

    private final SearchService searchService;

    @GetMapping
    @Operation(summary = "Global search across authorized leads, customers, deals and companies (min 2 characters)")
    public ApiResponse<List<SearchDtos.Hit>> search(@AuthenticationPrincipal CurrentUser actor,
                                                    @RequestParam(required = false) String q) {
        return ApiResponse.ok(searchService.search(actor, q));
    }
}
