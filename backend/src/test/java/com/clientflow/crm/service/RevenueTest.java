package com.clientflow.crm.service;

import com.clientflow.crm.entity.Deal;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;

/** Money must be summed with BigDecimal, never floating point: 0.10 + 0.20 must be exactly 0.30. */
class RevenueTest {

    @Test
    void sumsDealAmountsExactly() {
        Deal a = new Deal();
        a.setAmount(new BigDecimal("0.10"));
        Deal b = new Deal();
        b.setAmount(new BigDecimal("0.20"));
        assertEquals(0, new BigDecimal("0.30").compareTo(ReportService.sum(List.of(a, b))));
    }

    @Test
    void emptyListSumsToZero() {
        assertEquals(0, BigDecimal.ZERO.compareTo(ReportService.sum(List.of())));
    }
}
