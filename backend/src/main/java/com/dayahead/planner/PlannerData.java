package com.dayahead.planner;

import java.util.List;
import java.util.Map;
import com.fasterxml.jackson.databind.JsonNode;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * One account's whole planner, in the shape the browser sends and receives.
 * The annotations check each field; rules that compare fields live in {@link PlannerValidator}.
 *
 * @param notebook "All tasks", in display order
 * @param plans    tasks for each day, keyed by date ("2026-11-22"), each list in display order
 * @param settings Personalize settings; a JSON object stored as it is
 * @param revision version the browser last saw; required when updating, ignored on import
 */
public record PlannerData(
        @NotNull @Size(max = 5000) List<@NotNull @Valid NotebookTask> notebook,
        @NotNull @Size(max = 3660) Map<String, @NotNull @Size(max = 5000) List<@NotNull @Valid PlanItem>> plans,
        @NotNull JsonNode settings,
        Long revision) {

    public record NotebookTask(
            @NotBlank @Size(max = 128) String id,
            @NotBlank @Size(max = 120) String title,
            @Size(max = 64) String emoji,
            boolean pinned) {}

    /** A task in one day's plan. {@code notebookTaskId} links it to an "All tasks" item. */
    public record PlanItem(
            @NotBlank @Size(max = 128) String id,
            @NotBlank @Size(max = 120) String title,
            @Size(max = 64) String emoji,
            boolean completed,
            String notebookTaskId) {}
}
