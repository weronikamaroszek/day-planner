package com.dayahead.account;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import com.dayahead.security.SecurityConfiguration;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AccountController.class)
@Import(SecurityConfiguration.class)
class AccountControllerTest {
    @Autowired MockMvc mvc;
    @MockitoBean AccountService accounts;

    @Test
    void requiresCsrfToken() throws Exception {
        mvc.perform(post("/api/accounts").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"test@example.com\",\"password\":\"long password\"}"))
                .andExpect(status().isForbidden());
        verifyNoInteractions(accounts);
    }

    @Test
    void acceptsValidRequestWithCsrfToken() throws Exception {
        mvc.perform(post("/api/accounts").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"test@example.com\",\"password\":\"long password\"}"))
                .andExpect(status().isCreated());
        verify(accounts).register(anyString(), anyString());
    }
}
