package com.clientflow.crm.util;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import java.util.Map;

public final class Paging {

    private Paging() {}

    /**
     * Builds a Pageable from request parameters. Sort fields are whitelisted to prevent
     * arbitrary property access. Format: sort=field,asc|desc
     */
    public static Pageable of(int page, int size, String sort, Map<String, String> allowedSorts, String defaultField) {
        int safeSize = Math.min(Math.max(size, 1), 100);
        String property = defaultField;
        Sort.Direction direction = Sort.Direction.DESC;
        if (sort != null && !sort.isBlank()) {
            String[] parts = sort.split(",");
            String requested = parts[0].trim();
            if (allowedSorts.containsKey(requested)) {
                property = allowedSorts.get(requested);
            }
            if (parts.length > 1 && "asc".equalsIgnoreCase(parts[1].trim())) {
                direction = Sort.Direction.ASC;
            }
        }
        return PageRequest.of(Math.max(page, 0), safeSize, Sort.by(direction, property));
    }
}
