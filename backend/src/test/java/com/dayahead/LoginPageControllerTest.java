package com.dayahead;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;
import com.dayahead.security.SecurityConfiguration;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.forwardedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(LoginPageController.class)
@Import(SecurityConfiguration.class)
class LoginPageControllerTest {
    @Autowired MockMvc mvc;

    @Test
    void loginPageIsTheAppForGuests() throws Exception {
        mvc.perform(get("/login")).andExpect(status().isOk()).andExpect(forwardedUrl("/index.html"));
    }

    @Test
    void otherPathsStayBlocked() throws Exception {
        mvc.perform(get("/login/extra")).andExpect(status().isForbidden());
        mvc.perform(post("/login")).andExpect(status().isForbidden());
    }
}
