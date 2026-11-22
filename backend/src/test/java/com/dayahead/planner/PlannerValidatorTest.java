package com.dayahead.planner;

import java.util.List;
import java.util.Map;
import com.dayahead.planner.PlannerData.NotebookTask;
import com.dayahead.planner.PlannerData.PlanItem;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class PlannerValidatorTest {
    private final ObjectMapper json = new ObjectMapper();
    private final PlannerValidator validator = new PlannerValidator(json);
    private final NotebookTask task = new NotebookTask("a", "Read", "", false);

    private PlannerData planner(List<NotebookTask> notebook, Map<String, List<PlanItem>> plans) {
        return new PlannerData(notebook, plans, json.createObjectNode(), 1L);
    }

    private static PlanItem item(String id, String notebookTaskId) {
        return new PlanItem(id, "Read", "", false, notebookTaskId);
    }

    @Test
    void acceptsLinkedTasksOnRealDates() {
        assertThatCode(() -> validator.check(planner(List.of(task),
                Map.of("2028-02-29", List.of(item("p", "a"), item("q", null))))))
                .doesNotThrowAnyException();
    }

    @Test
    void rejectsDuplicateIdsAndMissingLinks() {
        assertThatThrownBy(() -> validator.check(planner(List.of(task, task), Map.of())))
                .isInstanceOf(InvalidPlannerException.class);
        assertThatThrownBy(() -> validator.check(planner(List.of(),
                Map.of("2026-11-01", List.of(item("p", null), item("p", null))))))
                .isInstanceOf(InvalidPlannerException.class);
        assertThatThrownBy(() -> validator.check(planner(List.of(),
                Map.of("2026-11-01", List.of(item("p", "missing"))))))
                .isInstanceOf(InvalidPlannerException.class);
    }

    @Test
    void rejectsDatesThatAreNotOnTheCalendar() {
        for (String date : List.of("2026-02-30", "2026-11-1", "tomorrow", "+2026-11-01")) {
            assertThatThrownBy(() -> validator.check(planner(List.of(), Map.of(date, List.of()))))
                    .as(date).isInstanceOf(InvalidPlannerException.class);
        }
    }

    @Test
    void rejectsSettingsThatAreNotAnObject() {
        var withArraySettings = new PlannerData(List.of(), Map.of(), json.createArrayNode(), 1L);
        assertThatThrownBy(() -> validator.check(withArraySettings)).isInstanceOf(InvalidPlannerException.class);
    }

    @Test
    void updatesNeedARevisionTheServerCouldHaveGiven() {
        for (Long revision : new Long[] {null, 0L, -1L, Long.MAX_VALUE}) {
            assertThatThrownBy(() -> validator.checkRevisionForUpdate(revision))
                    .as(String.valueOf(revision)).isInstanceOf(InvalidPlannerException.class);
        }
        assertThatCode(() -> validator.checkRevisionForUpdate(1L)).doesNotThrowAnyException();
    }
}
