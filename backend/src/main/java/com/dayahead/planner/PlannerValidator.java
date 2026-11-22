package com.dayahead.planner;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.HashSet;
import java.util.Set;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Component;

/** Rules for a planner that compare several fields, so they do not fit field annotations. */
@Component
public class PlannerValidator {
    private static final int MAX_JSON_LENGTH = 1_000_000;
    private final ObjectMapper json;

    public PlannerValidator(ObjectMapper json) {
        this.json = json;
    }

    public void check(PlannerData planner) {
        require(planner.settings().isObject(), "settings must be a JSON object");
        require(jsonLength(planner) <= MAX_JSON_LENGTH, "planner is too large");

        Set<String> notebookIds = new HashSet<>();
        for (var task : planner.notebook()) {
            require(notebookIds.add(task.id()), "duplicate task id");
        }
        planner.plans().forEach((date, items) -> {
            require(isCalendarDate(date), "plan dates must be real dates as YYYY-MM-DD");
            Set<String> itemIds = new HashSet<>();
            for (var item : items) {
                require(itemIds.add(item.id()), "duplicate plan item id");
                require(item.notebookTaskId() == null || notebookIds.contains(item.notebookTaskId()),
                        "plan item links to a task that does not exist");
            }
        });
    }

    /** Only a revision the server could have handed out (1 or more) can be used for an update. */
    public void checkRevisionForUpdate(Long revision) {
        require(revision != null && revision >= 1 && revision < Long.MAX_VALUE, "revision is required");
    }

    // Parsing alone accepts some odd forms, so the date must also print back the same way.
    private static boolean isCalendarDate(String date) {
        try {
            return LocalDate.parse(date).toString().equals(date);
        } catch (DateTimeParseException exception) {
            return false;
        }
    }

    private int jsonLength(PlannerData planner) {
        try {
            return json.writeValueAsString(planner).length();
        } catch (JsonProcessingException exception) {
            throw new InvalidPlannerException("planner cannot be read");
        }
    }

    private static void require(boolean condition, String message) {
        if (!condition) throw new InvalidPlannerException(message);
    }
}
