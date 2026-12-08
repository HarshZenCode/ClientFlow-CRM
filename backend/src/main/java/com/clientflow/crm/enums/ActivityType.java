package com.clientflow.crm.enums;

public enum ActivityType {
    CALL, MEETING, EMAIL, FOLLOW_UP, NOTE,
    STATUS_CHANGE, STAGE_CHANGE, ASSIGNMENT, CONVERSION, TASK_COMPLETED;

    /** Types that users may record manually. */
    public boolean isManual() {
        return this == CALL || this == MEETING || this == EMAIL || this == FOLLOW_UP || this == NOTE;
    }
}
