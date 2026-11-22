package com.dayahead.planner;

/**
 * The save is based on an older version than the one on the server, for example because
 * another device saved first. The API answers 409 Conflict and the browser keeps its copy.
 */
public class PlannerConflictException extends RuntimeException {
    public PlannerConflictException() {
        super("planner was changed by another save");
    }
}
