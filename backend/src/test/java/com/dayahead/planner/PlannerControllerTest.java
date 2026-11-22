package com.dayahead.planner;

import java.util.UUID;
import com.dayahead.JsonConfiguration;
import com.dayahead.security.SecurityConfiguration;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** The HTTP layer only: request checks and status codes, with the service replaced by a mock. */
@WebMvcTest(PlannerController.class)
@Import({SecurityConfiguration.class, JsonConfiguration.class})
class PlannerControllerTest {
    private static final String ACCOUNT = UUID.randomUUID().toString();
    private static final String EMPTY = "{\"notebook\":[],\"plans\":{},\"settings\":{}}";

    @Autowired MockMvc mvc;
    @MockitoBean PlannerService planners;

    @ParameterizedTest
    @ValueSource(strings = {
            "{\"notebook\":[{\"id\":1,\"title\":\"Read\"}],\"plans\":{},\"settings\":{}}",
            "{\"notebook\":[{\"id\":\"a\",\"title\":\"Read\",\"pinned\":\"true\"}],\"plans\":{},\"settings\":{}}",
            "{\"notebook\":[{\"id\":\"a\",\"title\":\"\"}],\"plans\":{},\"settings\":{}}",
            "{\"notebook\":[],\"plans\":{}}",
            "{\"revision\":1.5,\"notebook\":[],\"plans\":{},\"settings\":{}}"})
    void wrongJsonIsRejectedBeforeTheService(String body) throws Exception {
        mvc.perform(post("/api/planner/import").with(user(ACCOUNT)).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(planners);
    }

    @Test
    void serviceRulesBecomeStatusCodes() throws Exception {
        doThrow(new InvalidPlannerException("bad")).when(planners).importFirst(any(), any());
        mvc.perform(post("/api/planner/import").with(user(ACCOUNT)).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(EMPTY))
                .andExpect(status().isBadRequest());
        doThrow(new PlannerConflictException()).when(planners).replace(any(), any());
        mvc.perform(put("/api/planner").with(user(ACCOUNT)).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(EMPTY))
                .andExpect(status().isConflict());
    }

    @Test
    void changesNeedACsrfToken() throws Exception {
        mvc.perform(put("/api/planner").with(user(ACCOUNT))
                        .contentType(MediaType.APPLICATION_JSON).content(EMPTY))
                .andExpect(status().isForbidden());
        verifyNoInteractions(planners);
    }
}
