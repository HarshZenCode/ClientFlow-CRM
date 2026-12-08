package com.clientflow.crm.util;

import com.clientflow.crm.exception.ApiException;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Locale;

public final class DateRange {

    private DateRange() {}

    /** Inclusive date period used by dashboard and reports. */
    public record Period(String range, LocalDate start, LocalDate end) {
        public boolean contains(LocalDate date) {
            return date != null && !date.isBefore(start) && !date.isAfter(end);
        }

        public boolean containsInstant(Instant instant) {
            return instant != null && contains(toDate(instant));
        }
    }

    public static LocalDate today() {
        return LocalDate.now(ZoneOffset.UTC);
    }

    public static LocalDate toDate(Instant instant) {
        return instant == null ? null : instant.atZone(ZoneOffset.UTC).toLocalDate();
    }

    public static Period resolve(String range, LocalDate from, LocalDate to) {
        LocalDate today = today();
        String key = range == null || range.isBlank() ? "THIS_MONTH" : range.trim().toUpperCase(Locale.ROOT);
        return switch (key) {
            case "LAST_7_DAYS" -> new Period(key, today.minusDays(6), today);
            case "LAST_30_DAYS" -> new Period(key, today.minusDays(29), today);
            case "THIS_MONTH" -> new Period(key, today.withDayOfMonth(1), today);
            case "THIS_QUARTER" -> {
                int firstMonth = ((today.getMonthValue() - 1) / 3) * 3 + 1;
                yield new Period(key, today.withDayOfMonth(1).withMonth(firstMonth), today);
            }
            case "THIS_YEAR" -> new Period(key, today.withDayOfYear(1), today);
            case "CUSTOM" -> {
                if (from == null || to == null) {
                    throw ApiException.badRequest("A custom range requires both 'from' and 'to' dates");
                }
                if (to.isBefore(from)) {
                    throw ApiException.badRequest("'to' must be on or after 'from'");
                }
                yield new Period(key, from, to);
            }
            default -> throw ApiException.badRequest("Unsupported date range: " + range);
        };
    }
}
