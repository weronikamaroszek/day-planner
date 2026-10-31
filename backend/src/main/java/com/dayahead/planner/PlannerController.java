package com.dayahead.planner;

import java.sql.Date;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class PlannerController {
    private final JdbcTemplate jdbc;
    private final ObjectMapper json;

    public PlannerController(JdbcTemplate jdbc, ObjectMapper json) { this.jdbc = jdbc; this.json = json; }

    public record NotebookTask(String id, String title, String emoji, boolean pinned) {}
    public record PlanItem(String id, String title, String emoji, boolean completed, String notebookTaskId) {}
    public record Planner(List<NotebookTask> notebook, Map<String, List<PlanItem>> plans, JsonNode settings, long revision) {}

    @GetMapping("/api/planner")
    @Transactional(readOnly = true, isolation = org.springframework.transaction.annotation.Isolation.REPEATABLE_READ)
    public Planner get(Authentication authentication) throws JsonProcessingException {
        UUID userId = UUID.fromString(authentication.getName());
        var notebook = jdbc.query("SELECT id, title, emoji, pinned FROM notebook_task WHERE user_id = ? ORDER BY position, id",
                (rs, row) -> new NotebookTask(rs.getString("id"), rs.getString("title"), rs.getString("emoji"), rs.getBoolean("pinned")), userId);
        Map<String, List<PlanItem>> plans = new LinkedHashMap<>();
        jdbc.query("SELECT plan_date, id, title, emoji, completed, notebook_task_id FROM plan_item WHERE user_id = ? ORDER BY plan_date, position, id",
                (org.springframework.jdbc.core.RowCallbackHandler) rs -> {
                    Date date = rs.getDate("plan_date");
                    plans.computeIfAbsent(date.toLocalDate().toString(), ignored -> new java.util.ArrayList<>())
                            .add(new PlanItem(rs.getString("id"), rs.getString("title"), rs.getString("emoji"), rs.getBoolean("completed"), rs.getString("notebook_task_id")));
                }, userId);
        var settingsRows = jdbc.query("SELECT settings::text FROM planner_settings WHERE user_id = ?", (rs, row) -> rs.getString(1), userId);
        var revisions = jdbc.query("SELECT revision FROM planner_revision WHERE user_id = ?", (rs, row) -> rs.getLong(1), userId);
        return new Planner(notebook, plans, json.readTree(settingsRows.isEmpty() ? "{}" : settingsRows.get(0)), revisions.isEmpty() ? 0 : revisions.get(0));
    }
}
