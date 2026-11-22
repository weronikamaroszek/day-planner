package com.dayahead.planner;

import java.util.UUID;
import java.util.stream.Stream;
import com.dayahead.account.AccountService;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** The planner API against a real PostgreSQL database. Every test is rolled back. */
@SpringBootTest(properties = "spring.autoconfigure.exclude=org.springframework.boot.autoconfigure.security.servlet.UserDetailsServiceAutoConfiguration")
@AutoConfigureMockMvc
@Transactional
class PlannerApiIT {
    private static final String PASSWORD = "a unique test password";
    private static final String TASK = "{\"id\":\"a\",\"title\":\"Read\",\"emoji\":\"📖\",\"pinned\":false}";
    private static final String ITEM = "{\"id\":\"p\",\"title\":\"Read\",\"emoji\":\"📖\",\"completed\":false}";

    @Autowired MockMvc mvc;
    @Autowired AccountService accounts;
    Cookie session;

    @BeforeEach
    void signIn() throws Exception {
        String email = "test-" + UUID.randomUUID() + "@example.com";
        accounts.register(email, PASSWORD);
        session = mvc.perform(post("/api/login").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"" + PASSWORD + "\"}"))
                .andExpect(status().isOk()).andReturn().getResponse().getCookie("SESSION");
    }

    @Test
    void savedPlannerComesBackInTheSameOrderWithItsSettings() throws Exception {
        String data = """
                {"notebook":[
                  {"id":"b","title":"Second","pinned":true},
                  {"id":"a","title":"First","emoji":"📖","pinned":false}],
                 "plans":{
                  "2026-11-02":[{"id":"y","title":"Later","completed":true},{"id":"x","title":"Sooner","completed":false,"notebookTaskId":"a"}],
                  "2026-11-01":[{"id":"z","title":"Earlier","completed":false}]},
                 "settings":{"day-ahead-cool-color":"#3e6b58"}}""";
        importPlanner(data).andExpect(status().isCreated());
        mvc.perform(get("/api/planner").cookie(session)).andExpect(status().isOk())
                .andExpect(jsonPath("$.revision").value(1))
                .andExpect(jsonPath("$.notebook[0].id").value("b"))
                .andExpect(jsonPath("$.notebook[0].emoji").value(""))
                .andExpect(jsonPath("$.notebook[0].pinned").value(true))
                .andExpect(jsonPath("$.notebook[1].emoji").value("📖"))
                .andExpect(jsonPath("$.plans['2026-11-01'][0].title").value("Earlier"))
                .andExpect(jsonPath("$.plans['2026-11-02'][0].id").value("y"))
                .andExpect(jsonPath("$.plans['2026-11-02'][0].completed").value(true))
                .andExpect(jsonPath("$.plans['2026-11-02'][1].notebookTaskId").value("a"))
                .andExpect(jsonPath("$.settings['day-ahead-cool-color']").value("#3e6b58"));
    }

    static Stream<String> invalidPlanners() {
        String longTitle = "x".repeat(121);
        return Stream.of(
                "{\"plans\":{},\"settings\":{}}",
                "{\"notebook\":[],\"plans\":[],\"settings\":{}}",
                "{\"notebook\":[],\"plans\":{},\"settings\":[]}",
                "{\"notebook\":[],\"plans\":{}}",
                "{\"notebook\":[{\"id\":\"a\",\"title\":\" \"}],\"plans\":{},\"settings\":{}}",
                "{\"notebook\":[{\"id\":\"a\",\"title\":\"" + longTitle + "\"}],\"plans\":{},\"settings\":{}}",
                "{\"notebook\":[{\"id\":\"" + "i".repeat(129) + "\",\"title\":\"Read\"}],\"plans\":{},\"settings\":{}}",
                "{\"notebook\":[{\"id\":\"\",\"title\":\"Read\"}],\"plans\":{},\"settings\":{}}",
                "{\"notebook\":[{\"id\":1,\"title\":\"Read\"}],\"plans\":{},\"settings\":{}}",
                "{\"notebook\":[{\"id\":\"a\",\"title\":\"Read\",\"pinned\":\"yes\"}],\"plans\":{},\"settings\":{}}",
                "{\"notebook\":[{\"id\":\"a\",\"title\":\"Read\",\"emoji\":\"" + "e".repeat(65) + "\"}],\"plans\":{},\"settings\":{}}",
                "{\"notebook\":[" + TASK + "," + TASK + "],\"plans\":{},\"settings\":{}}",
                "{\"notebook\":[],\"plans\":{\"2026-11-01\":[" + ITEM + "," + ITEM + "]},\"settings\":{}}",
                "{\"notebook\":[],\"plans\":{\"2026-11-1\":[" + ITEM + "]},\"settings\":{}}",
                "{\"notebook\":[],\"plans\":{\"2026-02-30\":[" + ITEM + "]},\"settings\":{}}",
                "{\"notebook\":[],\"plans\":{\"2026-11-01\":\"not a list\"},\"settings\":{}}",
                "{\"notebook\":[],\"plans\":{\"2026-11-01\":[{\"id\":\"p\",\"title\":\"Read\",\"notebookTaskId\":\"missing\"}]},\"settings\":{}}",
                "{\"notebook\":[],\"plans\":{\"2026-11-01\":[{\"id\":\"p\",\"title\":\"Read\",\"completed\":1}]},\"settings\":{}}");
    }

    @ParameterizedTest
    @MethodSource("invalidPlanners")
    void invalidPlannerIsRejectedAndNothingIsSaved(String body) throws Exception {
        importPlanner(body).andExpect(status().isBadRequest());
        mvc.perform(get("/api/planner").cookie(session)).andExpect(status().isOk())
                .andExpect(jsonPath("$.revision").value(0))
                .andExpect(jsonPath("$.notebook.length()").value(0));
    }

    @ParameterizedTest
    @MethodSource("invalidRevisions")
    void updateNeedsAValidRevision(String revision) throws Exception {
        importPlanner("{\"notebook\":[],\"plans\":{},\"settings\":{}}").andExpect(status().isCreated());
        String body = "{" + revision + "\"notebook\":[],\"plans\":{},\"settings\":{}}";
        mvc.perform(put("/api/planner").cookie(session).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isBadRequest());
    }

    static Stream<String> invalidRevisions() {
        return Stream.of("", "\"revision\":0,", "\"revision\":1.5,", "\"revision\":\"1\",",
                "\"revision\":" + Long.MAX_VALUE + ",");
    }

    @Test
    void updateBeforeImportIsAConflict() throws Exception {
        mvc.perform(put("/api/planner").cookie(session).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"revision\":1,\"notebook\":[],\"plans\":{},\"settings\":{}}"))
                .andExpect(status().isConflict());
    }

    @Test
    void changesNeedSignInAndCsrfToken() throws Exception {
        String body = "{\"notebook\":[],\"plans\":{},\"settings\":{}}";
        mvc.perform(post("/api/planner/import").with(csrf()).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/planner/import").cookie(session).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isForbidden());
    }

    private org.springframework.test.web.servlet.ResultActions importPlanner(String body) throws Exception {
        return mvc.perform(post("/api/planner/import").cookie(session).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }
}
