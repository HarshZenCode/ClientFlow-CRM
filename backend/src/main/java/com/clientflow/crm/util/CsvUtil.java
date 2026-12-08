package com.clientflow.crm.util;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

public final class CsvUtil {

    private static final String UTF8_BOM = "\uFEFF";

    private CsvUtil() {}

    /** Escapes a cell and neutralises spreadsheet formula injection (=, +, -, @, tab, CR). */
    public static String cell(String value) {
        if (value == null) {
            return "";
        }
        String v = value;
        if (!v.isEmpty() && "=+-@\t\r".indexOf(v.charAt(0)) >= 0) {
            v = "'" + v;
        }
        boolean quote = v.contains(",") || v.contains("\"") || v.contains("\n") || v.contains("\r");
        return quote ? "\"" + v.replace("\"", "\"\"") + "\"" : v;
    }

    public static String build(List<String> headers, List<List<String>> rows) {
        StringBuilder sb = new StringBuilder(UTF8_BOM);
        sb.append(String.join(",", headers.stream().map(CsvUtil::cell).toList())).append("\r\n");
        for (List<String> row : rows) {
            sb.append(String.join(",", row.stream().map(CsvUtil::cell).toList())).append("\r\n");
        }
        return sb.toString();
    }

    /** Parses RFC 4180 style CSV text into rows, dropping fully blank lines. */
    public static List<List<String>> parseRows(String text) {
        String input = text.startsWith(UTF8_BOM) ? text.substring(1) : text;
        List<List<String>> rows = new ArrayList<>();
        List<String> row = new ArrayList<>();
        StringBuilder field = new StringBuilder();
        boolean inQuotes = false;
        for (int i = 0; i < input.length(); i++) {
            char c = input.charAt(i);
            if (inQuotes) {
                if (c == '"') {
                    if (i + 1 < input.length() && input.charAt(i + 1) == '"') {
                        field.append('"');
                        i++;
                    } else {
                        inQuotes = false;
                    }
                } else {
                    field.append(c);
                }
            } else if (c == '"') {
                inQuotes = true;
            } else if (c == ',') {
                row.add(field.toString());
                field.setLength(0);
            } else if (c == '\n' || c == '\r') {
                if (c == '\r' && i + 1 < input.length() && input.charAt(i + 1) == '\n') {
                    i++;
                }
                row.add(field.toString());
                field.setLength(0);
                rows.add(row);
                row = new ArrayList<>();
            } else {
                field.append(c);
            }
        }
        if (field.length() > 0 || !row.isEmpty()) {
            row.add(field.toString());
            rows.add(row);
        }
        return rows.stream().filter(r -> r.stream().anyMatch(s -> !s.isBlank())).toList();
    }

    /** Converts parsed rows into records keyed by normalised header (lowercase letters only). */
    public static List<Map<String, String>> toRecords(List<List<String>> rows) {
        if (rows.isEmpty()) {
            return List.of();
        }
        List<String> headers = rows.get(0).stream()
                .map(h -> h.toLowerCase(Locale.ROOT).replaceAll("[^a-z]", "")).toList();
        List<Map<String, String>> records = new ArrayList<>();
        for (List<String> row : rows.subList(1, rows.size())) {
            Map<String, String> record = new HashMap<>();
            for (int i = 0; i < headers.size(); i++) {
                record.put(headers.get(i), i < row.size() ? row.get(i).trim() : "");
            }
            records.add(record);
        }
        return records;
    }
}
