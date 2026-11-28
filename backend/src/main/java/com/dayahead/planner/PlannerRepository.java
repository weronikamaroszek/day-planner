package com.dayahead.planner;

import java.sql.Date;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import com.dayahead.planner.PlannerData.NotebookTask;
import com.dayahead.planner.PlannerData.PlanItem;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowCallbackHandler;
import org.springframework.stereotype.Repository;

/** All SQL for the planner tables. Every query is limited to one account's rows. */
@Repository
public class PlannerRepository {
    private final JdbcTemplate jdbc;

    public PlannerRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<NotebookTask> findNotebook(UUID user) {
        return jdbc.query("SELECT id, title, emoji, pinned FROM notebook_task WHERE user_id = ? ORDER BY position, id",
                (rs, row) -> new NotebookTask(rs.getString("id"), rs.getString("title"),
                        rs.getString("emoji"), rs.getBoolean("pinned")),
                user);
    }

    /** Plans by date (oldest first), each in display order. */
    public Map<String, List<PlanItem>> findPlans(UUID user) {
        Map<String, List<PlanItem>> plans = new LinkedHashMap<>();
        jdbc.query("SELECT plan_date, id, title, emoji, completed, notebook_task_id FROM plan_item "
                        + "WHERE user_id = ? ORDER BY plan_date, position, id",
                (RowCallbackHandler) rs -> plans
                        .computeIfAbsent(rs.getDate("plan_date").toLocalDate().toString(), date -> new ArrayList<>())
                        .add(new PlanItem(rs.getString("id"), rs.getString("title"), rs.getString("emoji"),
                                rs.getBoolean("completed"), rs.getString("notebook_task_id"))),
                user);
        return plans;
    }

    public Optional<String> findSettingsJson(UUID user) {
        return jdbc.query("SELECT settings::text FROM planner_settings WHERE user_id = ?",
                (rs, row) -> rs.getString(1), user).stream().findFirst();
    }

    public Optional<Long> findRevision(UUID user) {
        return jdbc.query("SELECT revision FROM planner_revision WHERE user_id = ?",
                (rs, row) -> rs.getLong(1), user).stream().findFirst();
    }

    /** Reads the revision and locks it until the transaction ends, so two saves cannot overlap. */
    public Optional<Long> lockRevision(UUID user) {
        return jdbc.query("SELECT revision FROM planner_revision WHERE user_id = ? FOR UPDATE",
                (rs, row) -> rs.getLong(1), user).stream().findFirst();
    }

    public void createRevisionIfMissing(UUID user) {
        jdbc.update("INSERT INTO planner_revision (user_id, revision) VALUES (?, 0) ON CONFLICT (user_id) DO NOTHING", user);
    }

    public void setRevision(UUID user, long revision) {
        jdbc.update("UPDATE planner_revision SET revision = ? WHERE user_id = ?", revision, user);
    }

    public boolean hasData(UUID user) {
        return Boolean.TRUE.equals(jdbc.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM notebook_task WHERE user_id = ? UNION ALL "
                        + "SELECT 1 FROM daily_plan WHERE user_id = ? UNION ALL "
                        + "SELECT 1 FROM planner_settings WHERE user_id = ?)",
                Boolean.class, user, user, user));
    }

    /** Deletes the planner data; the revision row stays. Plan items go first because they refer to the rest. */
    public void deleteAll(UUID user) {
        jdbc.update("DELETE FROM plan_item WHERE user_id = ?", user);
        jdbc.update("DELETE FROM daily_plan WHERE user_id = ?", user);
        jdbc.update("DELETE FROM notebook_task WHERE user_id = ?", user);
        jdbc.update("DELETE FROM planner_settings WHERE user_id = ?", user);
    }

    /**
     * Saves the whole planner. The position columns keep the order of each list.
     * Rows are sent in batches, so a large planner needs a few database round trips instead of one per row.
     */
    public void insertAll(UUID user, PlannerData planner) {
        List<Object[]> tasks = new ArrayList<>();
        int position = 0;
        for (var task : planner.notebook()) {
            tasks.add(new Object[] {user, task.id(), task.title(), emptyIfNull(task.emoji()), task.pinned(), position++});
        }
        List<Object[]> days = new ArrayList<>();
        List<Object[]> items = new ArrayList<>();
        for (var plan : planner.plans().entrySet()) {
            Date date = Date.valueOf(plan.getKey());
            days.add(new Object[] {user, date});
            position = 0;
            for (var item : plan.getValue()) {
                items.add(new Object[] {user, date, item.id(), item.notebookTaskId(), item.title(),
                        emptyIfNull(item.emoji()), item.completed(), position++});
            }
        }
        // Order matters: plan items refer to both days and notebook tasks.
        jdbc.batchUpdate("INSERT INTO notebook_task (user_id, id, title, emoji, pinned, position) VALUES (?, ?, ?, ?, ?, ?)",
                tasks);
        jdbc.batchUpdate("INSERT INTO daily_plan (user_id, plan_date) VALUES (?, ?)", days);
        jdbc.batchUpdate("INSERT INTO plan_item (user_id, plan_date, id, notebook_task_id, title, emoji, completed, position) "
                + "VALUES (?, ?, ?, ?, ?, ?, ?, ?)", items);
        jdbc.update("INSERT INTO planner_settings (user_id, settings) VALUES (?, CAST(? AS jsonb))",
                user, planner.settings().toString());
    }

    private static String emptyIfNull(String value) {
        return value == null ? "" : value;
    }
}
