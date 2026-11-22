package com.dayahead.planner;

/** The planner sent by the browser breaks a rule; the API answers 400 Bad Request. */
public class InvalidPlannerException extends RuntimeException {
    public InvalidPlannerException(String message) {
        super(message);
    }
}
