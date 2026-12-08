package com.clientflow.crm.exception;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.time.Instant;
import java.util.Map;

/** Consistent error body returned by every failing API call. */
public record ApiError(boolean success, String message, Map<String, String> errors, String timestamp) {

    public static ApiError of(String message) {
        return new ApiError(false, message, Map.of(), Instant.now().toString());
    }

    public static ApiError of(String message, Map<String, String> errors) {
        return new ApiError(false, message, errors, Instant.now().toString());
    }

    public static void write(HttpServletResponse response, ObjectMapper mapper, int status, String message) throws IOException {
        response.setStatus(status);
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        mapper.writeValue(response.getOutputStream(), of(message));
    }
}
