package com.clientflow.crm.util;

import com.clientflow.crm.exception.ApiException;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class UtilTest {

    @Test
    void csvCellNeutralisesFormulaInjection() {
        assertTrue(CsvUtil.cell("=1+1").startsWith("'="));
        assertTrue(CsvUtil.cell("+SUM(A1)").startsWith("'"));
        assertTrue(CsvUtil.cell("@cmd").startsWith("'"));
    }

    @Test
    void csvCellQuotesValuesWithCommas() {
        assertEquals("\"Acme, Inc\"", CsvUtil.cell("Acme, Inc"));
    }

    @Test
    void csvParserHandlesQuotedFieldsAndBlankLines() {
        List<List<String>> rows = CsvUtil.parseRows("First Name,Notes\r\nRahul,\"Likes, pricing\"\r\n\r\n");
        assertEquals(2, rows.size());
        assertEquals("Likes, pricing", rows.get(1).get(1));
    }

    @Test
    void recordsUseNormalisedHeaders() {
        List<Map<String, String>> records = CsvUtil.toRecords(CsvUtil.parseRows("First Name,Last Name\nAsha,Rao\n"));
        assertEquals("Asha", records.get(0).get("firstname"));
    }

    @Test
    void customRangeRequiresBothDates() {
        assertThrows(ApiException.class, () -> DateRange.resolve("CUSTOM", LocalDate.now(), null));
    }

    @Test
    void customRangeRejectsReversedDates() {
        LocalDate today = LocalDate.now();
        assertThrows(ApiException.class, () -> DateRange.resolve("CUSTOM", today, today.minusDays(3)));
    }

    @Test
    void thisYearStartsOnFirstJanuary() {
        DateRange.Period p = DateRange.resolve("THIS_YEAR", null, null);
        assertEquals(1, p.start().getDayOfYear());
    }

    @Test
    void unknownRangeIsRejected() {
        assertThrows(ApiException.class, () -> DateRange.resolve("NEXT_CENTURY", null, null));
    }
}
