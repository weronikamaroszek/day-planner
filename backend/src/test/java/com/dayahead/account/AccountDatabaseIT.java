package com.dayahead.account;

import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;

@SpringBootTest(properties = {"spring.autoconfigure.exclude=org.springframework.boot.autoconfigure.security.servlet.UserDetailsServiceAutoConfiguration",
        "app.registration.allowed-email=owner-it@example.com"})
@AutoConfigureMockMvc
@Transactional
class AccountDatabaseIT {
    @Autowired AccountService accounts;
    @Autowired JdbcTemplate jdbc;
    @Autowired PasswordEncoder passwords;
    @Autowired MockMvc mvc;

    @Test
    void savesHashAndRejectsDuplicateEmail() {
        String email = "test-" + UUID.randomUUID() + "@example.com";
        String password = "a unique test password";
        UUID id = accounts.register(email, password);

        String storedHash = jdbc.queryForObject(
                "SELECT password_hash FROM app_user WHERE id = ?", String.class, id);
        assertThat(storedHash).isNotEqualTo(password);
        assertThat(passwords.matches(password, storedHash)).isTrue();
        assertThatThrownBy(() -> accounts.register(email.toUpperCase(), password))
                .isInstanceOf(AccountAlreadyExistsException.class);
    }

    @Test
    void registerLoginAndLogoutThroughApi() throws Exception {
        String email = "owner-it@example.com";
        String body = "{\"email\":\"" + email + "\",\"password\":\"a unique test password\"}";
        mvc.perform(post("/api/accounts").with(csrf()).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated());
        mvc.perform(post("/api/accounts").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"other@example.com\",\"password\":\"a unique test password\"}"))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/registration")).andExpect(jsonPath("$.open").value(false));
        var login = mvc.perform(post("/api/login").with(csrf()).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk()).andReturn();
        var session = (MockHttpSession) login.getRequest().getSession(false);
        mvc.perform(get("/api/me").session(session)).andExpect(status().isOk());
        mvc.perform(put("/api/profile").session(session).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Alex\",\"avatar\":\"🦊\"}"))
                .andExpect(status().isOk());
        mvc.perform(get("/api/profile").session(session)).andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Alex"))
                .andExpect(jsonPath("$.avatar").value("🦊"));
        mvc.perform(put("/api/profile").session(session).contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Other\",\"avatar\":\"🌱\"}"))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/logout").session(session).with(csrf())).andExpect(status().isNoContent());
        mvc.perform(get("/api/me")).andExpect(status().isForbidden());
    }

    @Test
    void planCannotReferToAnotherAccountsTask() {
        UUID first = accounts.register("test-" + UUID.randomUUID() + "@example.com", "a unique test password");
        UUID second = accounts.register("test-" + UUID.randomUUID() + "@example.com", "a unique test password");
        jdbc.update("INSERT INTO notebook_task (user_id, id, title, position) VALUES (?, ?, ?, ?)", first, "task-1", "Private task", 0);
        jdbc.update("INSERT INTO daily_plan (user_id, plan_date) VALUES (?, ?)", second, java.sql.Date.valueOf("2026-10-31"));

        assertThatThrownBy(() -> jdbc.update("INSERT INTO plan_item (user_id, plan_date, id, notebook_task_id, title, position) VALUES (?, ?, ?, ?, ?, ?)",
                second, java.sql.Date.valueOf("2026-10-31"), "item-1", "task-1", "Private task", 0))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void plannerApiReturnsOnlyCurrentAccountsTasks() throws Exception {
        String emailA = "test-" + UUID.randomUUID() + "@example.com";
        String emailB = "test-" + UUID.randomUUID() + "@example.com";
        String password = "a unique test password";
        UUID userA = accounts.register(emailA, password);
        accounts.register(emailB, password);
        jdbc.update("INSERT INTO notebook_task (user_id, id, title, position) VALUES (?, ?, ?, ?)",
                userA, "private-task", "Private task", 0);
        var loginA = mvc.perform(post("/api/login").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + emailA + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isOk()).andReturn();
        var loginB = mvc.perform(post("/api/login").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + emailB + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isOk()).andReturn();
        mvc.perform(get("/api/planner").session((MockHttpSession) loginA.getRequest().getSession(false)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.notebook[0].title").value("Private task"));
        mvc.perform(get("/api/planner").session((MockHttpSession) loginB.getRequest().getSession(false)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.notebook.length()").value(0));
        mvc.perform(get("/api/planner")).andExpect(status().isForbidden());
    }

    @Test
    void importsOnlyOnceAndKeepsOriginalData() throws Exception {
        String email = "test-" + UUID.randomUUID() + "@example.com";
        accounts.register(email, "a unique test password");
        var login = mvc.perform(post("/api/login").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\",\"password\":\"a unique test password\"}"))
                .andExpect(status().isOk()).andReturn();
        var session = (MockHttpSession) login.getRequest().getSession(false);
        String data = "{\"notebook\":[{\"id\":\"a\",\"title\":\"Read\",\"emoji\":\"📖\",\"pinned\":false}],"
                + "\"plans\":{\"2026-11-01\":[{\"id\":\"p\",\"title\":\"Read\",\"emoji\":\"📖\",\"completed\":false,\"notebookTaskId\":\"a\"}]},\"settings\":{\"color\":\"blue\"}}";
        mvc.perform(post("/api/planner/import").session(session).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(data))
                .andExpect(status().isCreated());
        mvc.perform(post("/api/planner/import").session(session).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(data))
                .andExpect(status().isConflict());
        mvc.perform(get("/api/planner").session(session)).andExpect(status().isOk())
                .andExpect(jsonPath("$.notebook[0].title").value("Read"))
                .andExpect(jsonPath("$.revision").value(1));
        String updated = data.replaceFirst("\\{", "{\"revision\":1,").replace("Read", "Read a book");
        mvc.perform(put("/api/planner").session(session).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(updated))
                .andExpect(status().isNoContent());
        mvc.perform(put("/api/planner").session(session).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(updated))
                .andExpect(status().isConflict());
        mvc.perform(get("/api/planner").session(session)).andExpect(status().isOk())
                .andExpect(jsonPath("$.notebook[0].title").value("Read a book"))
                .andExpect(jsonPath("$.revision").value(2));
    }
}
