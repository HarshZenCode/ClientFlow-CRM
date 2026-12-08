package com.clientflow.crm.controller;

import com.clientflow.crm.dto.ApiResponse;
import com.clientflow.crm.dto.InquiryDtos;
import com.clientflow.crm.service.InquiryService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/public")
@RequiredArgsConstructor
@Tag(name = "Public website")
public class PublicController {

    private final InquiryService inquiries;

    @PostMapping("/inquiries")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Submit an enquiry from the website (rate limited to 5 per minute per address)")
    public ApiResponse<Void> submit(@Valid @RequestBody InquiryDtos.SubmitRequest request) {
        inquiries.submitPublic(request);
        return ApiResponse.ok("Thank you. Our team will contact you shortly.", null);
    }

    @GetMapping("/stats")
    @Operation(summary = "Aggregate website enquiry statistics (no personal data)")
    public ApiResponse<InquiryDtos.Stats> stats() {
        return ApiResponse.ok(inquiries.publicStats());
    }
}
