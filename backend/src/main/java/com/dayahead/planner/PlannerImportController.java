package com.dayahead.planner;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.HashSet;
import java.util.UUID;
import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class PlannerImportController {
    private final JdbcTemplate jdbc;
    public PlannerImportController(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    @PostMapping("/api/planner/import")
    @Transactional
    public ResponseEntity<Void> importPlanner(Authentication authentication, @RequestBody JsonNode body) {
        if (!valid(body)) return ResponseEntity.badRequest().build();
        UUID user = UUID.fromString(authentication.getName());
        jdbc.update("INSERT INTO planner_revision (user_id, revision) VALUES (?, 0) ON CONFLICT (user_id) DO NOTHING", user);
        long revision = jdbc.queryForObject("SELECT revision FROM planner_revision WHERE user_id = ? FOR UPDATE", Long.class, user);
        boolean hasData = Boolean.TRUE.equals(jdbc.queryForObject("SELECT EXISTS (SELECT 1 FROM notebook_task WHERE user_id = ? UNION ALL SELECT 1 FROM daily_plan WHERE user_id = ? UNION ALL SELECT 1 FROM planner_settings WHERE user_id = ?)", Boolean.class, user, user, user));
        if (revision != 0 || hasData) return ResponseEntity.status(409).build();
        write(user, body);
        jdbc.update("UPDATE planner_revision SET revision = 1 WHERE user_id = ?", user);
        return ResponseEntity.status(201).build();
    }

    @PutMapping("/api/planner")
    @Transactional
    public ResponseEntity<Void> updatePlanner(Authentication authentication, @RequestBody JsonNode body) {
        if (!valid(body) || !body.path("revision").isIntegralNumber() || !body.path("revision").canConvertToLong()
                || body.path("revision").asLong() < 1 || body.path("revision").asLong() == Long.MAX_VALUE)
            return ResponseEntity.badRequest().build();
        UUID user = UUID.fromString(authentication.getName());
        var versions = jdbc.query("SELECT revision FROM planner_revision WHERE user_id = ? FOR UPDATE", (rs, row) -> rs.getLong(1), user);
        if (versions.isEmpty() || versions.get(0) != body.path("revision").asLong()) return ResponseEntity.status(409).build();
        jdbc.update("DELETE FROM plan_item WHERE user_id = ?", user);
        jdbc.update("DELETE FROM daily_plan WHERE user_id = ?", user);
        jdbc.update("DELETE FROM notebook_task WHERE user_id = ?", user);
        jdbc.update("DELETE FROM planner_settings WHERE user_id = ?", user);
        write(user, body);
        jdbc.update("UPDATE planner_revision SET revision = revision + 1 WHERE user_id = ?", user);
        return ResponseEntity.noContent().build();
    }

    private void write(UUID user, JsonNode body) {
        int position = 0;
        for (JsonNode task : body.path("notebook")) {
            jdbc.update("INSERT INTO notebook_task (user_id,id,title,emoji,pinned,position) VALUES (?,?,?,?,?,?)", user,
                    task.path("id").asText(), task.path("title").asText(), task.path("emoji").asText(""), task.path("pinned").asBoolean(), position++);
        }
        var plans = body.path("plans").fields();
        while (plans.hasNext()) {
            var plan = plans.next();
            var date = java.sql.Date.valueOf(plan.getKey());
            jdbc.update("INSERT INTO daily_plan (user_id,plan_date) VALUES (?,?)", user, date);
            position = 0;
            for (JsonNode item : plan.getValue()) {
                String reference = item.hasNonNull("notebookTaskId") ? item.path("notebookTaskId").asText() : null;
                jdbc.update("INSERT INTO plan_item (user_id,plan_date,id,notebook_task_id,title,emoji,completed,position) VALUES (?,?,?,?,?,?,?,?)", user, date,
                        item.path("id").asText(), reference, item.path("title").asText(), item.path("emoji").asText(""), item.path("completed").asBoolean(), position++);
            }
        }
        jdbc.update("INSERT INTO planner_settings (user_id,settings) VALUES (?, CAST(? AS jsonb))", user, body.path("settings").toString());
    }

    private static boolean valid(JsonNode body) {
        if (body == null || !body.isObject() || !body.path("notebook").isArray() || !body.path("plans").isObject()
                || !body.path("settings").isObject() || body.toString().length() > 1_000_000 || body.path("notebook").size() > 5000 || body.path("plans").size() > 3660) return false;
        var ids = new HashSet<String>();
        for (var task : body.path("notebook")) {
            if (!validTask(task, "pinned") || !ids.add(task.path("id").asText())) return false;
        }
        var plans = body.path("plans").fields();
        while (plans.hasNext()) {
            var plan = plans.next();
            try { if (!LocalDate.parse(plan.getKey()).toString().equals(plan.getKey())) return false; }
            catch (DateTimeParseException e) { return false; }
            if (!plan.getValue().isArray() || plan.getValue().size() > 5000) return false;
            var itemIds = new HashSet<String>();
            for (var item : plan.getValue()) {
                if (!validTask(item, "completed") || !itemIds.add(item.path("id").asText())) return false;
                if (item.hasNonNull("notebookTaskId") && (!item.path("notebookTaskId").isTextual() || !ids.contains(item.path("notebookTaskId").asText()))) return false;
            }
        }
        return true;
    }

    private static boolean validTask(JsonNode item, String flag) {
        return item.isObject() && item.path("id").isTextual() && !item.path("id").asText().isBlank()
                && item.path("id").asText().length() <= 128 && item.path("title").isTextual()
                && !item.path("title").asText().isBlank() && item.path("title").asText().length() <= 120
                && (!item.has("emoji") || (item.path("emoji").isTextual() && item.path("emoji").asText().length() <= 64))
                && (!item.has(flag) || item.path(flag).isBoolean());
    }
}
