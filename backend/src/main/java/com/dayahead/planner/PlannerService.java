package com.dayahead.planner;

import java.util.UUID;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Loading and saving an account's planner. The browser always sends the whole planner;
 * the revision number stops an older copy from overwriting a newer one.
 */
@Service
public class PlannerService {
    private final PlannerRepository planners;
    private final PlannerValidator validator;
    private final ObjectMapper json;

    public PlannerService(PlannerRepository planners, PlannerValidator validator, ObjectMapper json) {
        this.planners = planners;
        this.validator = validator;
        this.json = json;
    }

    /** One consistent snapshot: REPEATABLE_READ keeps a save in between from mixing old and new rows. */
    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public PlannerData load(UUID user) {
        String settings = planners.findSettingsJson(user).orElse("{}");
        try {
            return new PlannerData(planners.findNotebook(user), planners.findPlans(user),
                    json.readTree(settings), planners.findRevision(user).orElse(0L));
        } catch (JsonProcessingException exception) {
            throw new IllegalStateException("Stored settings are not valid JSON", exception);
        }
    }

    /**
     * Saves the guest planner from the browser the first time an account is used.
     * Only an empty account at revision 0 accepts it, so an import cannot overwrite data.
     */
    @Transactional
    public void importFirst(UUID user, PlannerData planner) {
        validator.check(planner);
        planners.createRevisionIfMissing(user);
        long revision = planners.lockRevision(user).orElseThrow();
        if (revision != 0 || planners.hasData(user)) throw new PlannerConflictException();
        planners.insertAll(user, planner);
        planners.setRevision(user, 1);
    }

    /** Replaces the planner if the browser's copy is based on the newest saved revision. */
    @Transactional
    public void replace(UUID user, PlannerData planner) {
        validator.check(planner);
        validator.checkRevisionForUpdate(planner.revision());
        long current = planners.lockRevision(user).orElseThrow(PlannerConflictException::new);
        if (current != planner.revision()) throw new PlannerConflictException();
        planners.deleteAll(user);
        planners.insertAll(user, planner);
        planners.setRevision(user, current + 1);
    }
}
