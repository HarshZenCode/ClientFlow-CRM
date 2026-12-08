package com.clientflow.crm.service;

import com.clientflow.crm.enums.DealStage;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class DealStageTest {

    @Test
    void openStagesMoveFreelyBetweenEachOther() {
        assertTrue(DealStage.NEW_OPPORTUNITY.canTransitionTo(DealStage.PROPOSAL));
        assertTrue(DealStage.NEGOTIATION.canTransitionTo(DealStage.WON));
        assertTrue(DealStage.QUALIFICATION.canTransitionTo(DealStage.LOST));
    }

    @Test
    void closedStagesAreTerminal() {
        assertFalse(DealStage.WON.canTransitionTo(DealStage.NEGOTIATION));
        assertFalse(DealStage.LOST.canTransitionTo(DealStage.NEW_OPPORTUNITY));
    }

    @Test
    void sameStageIsNotATransition() {
        assertFalse(DealStage.PROPOSAL.canTransitionTo(DealStage.PROPOSAL));
    }

    @Test
    void defaultProbabilitiesMatchPipelineStages() {
        assertTrue(DealStage.WON.getDefaultProbability() == 100);
        assertTrue(DealStage.LOST.getDefaultProbability() == 0);
    }
}
