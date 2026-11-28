package com.dayahead;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/**
 * The owner signs in at /login. It is the same single-page app as "/", so the server returns
 * index.html and the app shows its sign-in screen. Login itself still goes through POST /api/login.
 */
@Controller
public class LoginPageController {
    @GetMapping("/login")
    String loginPage() {
        return "forward:/index.html";
    }
}
