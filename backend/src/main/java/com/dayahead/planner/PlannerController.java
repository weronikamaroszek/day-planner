package com.dayahead.planner;

import java.util.UUID;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** HTTP endpoints for the signed-in account's planner. The work happens in {@link PlannerService}. */
@RestController
@RequestMapping("/api/planner")
public class PlannerController {
    private final PlannerService planners;

    public PlannerController(PlannerService planners) {
        this.planners = planners;
    }

    @GetMapping
    public PlannerData get(Authentication authentication) {
        return planners.load(userId(authentication));
    }

    @PostMapping("/import")
    public ResponseEntity<Void> importPlanner(Authentication authentication, @Valid @RequestBody PlannerData planner) {
        planners.importFirst(userId(authentication), planner);
        return ResponseEntity.status(HttpStatus.CREATED).build();
    }

    @PutMapping
    public ResponseEntity<Void> replace(Authentication authentication, @Valid @RequestBody PlannerData planner) {
        planners.replace(userId(authentication), planner);
        return ResponseEntity.noContent().build();
    }

    @ExceptionHandler(InvalidPlannerException.class)
    ResponseEntity<Void> invalid() {
        return ResponseEntity.badRequest().build();
    }

    @ExceptionHandler(PlannerConflictException.class)
    ResponseEntity<Void> conflict() {
        return ResponseEntity.status(HttpStatus.CONFLICT).build();
    }

    // Sign-in stores the account id as the principal name (see SessionController).
    private static UUID userId(Authentication authentication) {
        return UUID.fromString(authentication.getName());
    }
}
