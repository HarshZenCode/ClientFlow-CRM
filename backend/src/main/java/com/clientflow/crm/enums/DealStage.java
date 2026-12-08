package com.clientflow.crm.enums;

public enum DealStage {
    NEW_OPPORTUNITY(10), QUALIFICATION(25), PROPOSAL(50), NEGOTIATION(75), WON(100), LOST(0);

    private final int defaultProbability;

    DealStage(int defaultProbability) {
        this.defaultProbability = defaultProbability;
    }

    public int getDefaultProbability() {
        return defaultProbability;
    }

    public boolean isOpen() {
        return this != WON && this != LOST;
    }

    /** Open stages can move freely to another stage; WON and LOST are terminal. */
    public boolean canTransitionTo(DealStage target) {
        return isOpen() && target != null && target != this;
    }
}
