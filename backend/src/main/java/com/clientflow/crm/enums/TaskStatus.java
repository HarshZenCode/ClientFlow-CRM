package com.clientflow.crm.enums;

public enum TaskStatus {
    PENDING, IN_PROGRESS, COMPLETED, CANCELLED;

    public boolean isOpen() {
        return this == PENDING || this == IN_PROGRESS;
    }
}
