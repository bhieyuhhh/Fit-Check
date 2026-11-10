"use strict";

document.addEventListener("DOMContentLoaded", function () {

    // SUPABASE CONNECTION
    if (!window.supabase) {
        console.error("Supabase library was not loaded.");
        return;
    }

    const supabaseClient = window.supabase.createClient(
        "https://qzbzwqmwdtwubzxnmgyo.supabase.co",
        "sb_publishable_q4URHrdgijmrDR600IoBOQ_lH87NhRw"
    );

    // FORM ELEMENTS
    const registerForm = document.getElementById("registerForm");
    const fullnameInput = document.getElementById("fullname");
    const emailInput = document.getElementById("email");
    const passwordInput = document.getElementById("password");
    const confirmPasswordInput = document.getElementById("confirm-password");
    const registerButton = document.getElementById("registerButton");

    const emailStatus = document.getElementById("emailStatus");
    const strengthLabel = document.getElementById("strengthLabel");
    const strengthBars = document.querySelectorAll(".strength-bar");

    const requirements = {
        length: document.getElementById("reqLength"),
        number: document.getElementById("reqNumber"),
        uppercase: document.getElementById("reqUppercase"),
        symbol: document.getElementById("reqSymbol")
    };

    const matchStatus = document.getElementById("matchStatus");
    const formMessage = document.getElementById("formMessage");

    // CHECK REQUIRED ELEMENTS
    if (
        !registerForm ||
        !fullnameInput ||
        !emailInput ||
        !passwordInput ||
        !confirmPasswordInput ||
        !registerButton
    ) {
        console.error("Registration form elements are missing.");
        return;
    }

    // DISPLAY FORM MESSAGES
    function showMessage(message, type) {
        if (!formMessage) return;

        formMessage.textContent = message;
        formMessage.className = "form-message visible " + type;
    }

    function clearMessage() {
        if (!formMessage) return;

        formMessage.textContent = "";
        formMessage.className = "form-message";
    }

    // CHECK GOOGLE SIGNUP ERROR
    const registrationParams = new URLSearchParams(
        window.location.search
    );

    const googleErrorModal = document.getElementById("googleErrorModal");
    const closeGoogleError = document.getElementById("closeGoogleError");

    if (registrationParams.get("google_error") === "unregistered") {

        if (googleErrorModal) {
            googleErrorModal.classList.add("show");
        }

        window.history.replaceState(
            {},
            document.title,
            window.location.pathname
        );
    }

    // CLOSE GOOGLE ERROR POPUP
    if (closeGoogleError && googleErrorModal) {
        closeGoogleError.addEventListener("click", function () {
            googleErrorModal.classList.remove("show");
        });
    }

    // VALIDATE EMAIL FORMAT
    function isValidEmailFormat(value) {
        const email = value.trim();

        const emailPattern =
            /^[^\s@]+@(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,63}$/;

        return emailPattern.test(email);
    }

    // UPDATE EMAIL VALIDATION STATUS
    function updateEmailStatus() {
        if (!emailStatus) return;

        const email = emailInput.value.trim();

        if (!email) {
            emailStatus.textContent = "◎ ENTER EMAIL";
            emailStatus.className = "valid-domain is-empty";
        } else if (isValidEmailFormat(email)) {
            emailStatus.textContent = "✓ VALID EMAIL";
            emailStatus.className = "valid-domain is-valid";
        } else {
            emailStatus.textContent = "✕ INVALID EMAIL";
            emailStatus.className = "valid-domain is-invalid";
        }
    }

    // CHECK EMAIL WHILE TYPING
    emailInput.addEventListener("input", function () {
        updateEmailStatus();
        clearMessage();
    });

    emailInput.addEventListener("blur", updateEmailStatus);

    // CHECK PASSWORD REQUIREMENTS
    function checkPasswordRequirements(password) {
        return {
            length: password.length >= 8,
            number: /[0-9]/.test(password),
            uppercase: /[A-Z]/.test(password),
            symbol: /[^A-Za-z0-9]/.test(password)
        };
    }

    // UPDATE PASSWORD STRENGTH
    function updatePasswordStrength() {
        const password = passwordInput.value;
        const checks = checkPasswordRequirements(password);

        const labels = {
            length: "8+ characters",
            number: "1+ numeric digit",
            uppercase: "1+ uppercase letter",
            symbol: "1+ symbol (!@#$%)"
        };

        Object.keys(checks).forEach(function (key) {
            const element = requirements[key];

            if (!element) return;

            const passed = checks[key];

            element.textContent =
                (passed ? "✓ " : "○ ") + labels[key];

            element.classList.toggle("valid", passed);
        });

        const score = Object.values(checks).filter(Boolean).length;

        let filledBars = 0;
        let strength = "ENTER PASSWORD";

        if (password.length > 0) {
            if (score <= 1) {
                filledBars = 1;
                strength = "WEAK";
            } else if (score <= 3) {
                filledBars = 2;
                strength = "MEDIUM";
            } else {
                filledBars = 3;
                strength = "STRONG";
            }
        }

        strengthBars.forEach(function (bar, index) {
            bar.classList.toggle("filled", index < filledBars);
        });

        if (strengthLabel) {
            strengthLabel.textContent = strength;

            if (password.length === 0) {
                strengthLabel.style.color = "";
                strengthLabel.style.background = "";
            } else if (score === 4) {
                strengthLabel.style.color = "#087f73";
                strengthLabel.style.background = "#a1f3e7";
            } else if (score >= 2) {
                strengthLabel.style.color = "#8a6500";
                strengthLabel.style.background = "#fff0bd";
            } else {
                strengthLabel.style.color = "#c62828";
                strengthLabel.style.background = "#fbdada";
            }
        }

        updatePasswordMatch();
    }

    // CHECK IF PASSWORDS MATCH
    function updatePasswordMatch() {
        if (!matchStatus) return;

        const password = passwordInput.value;
        const confirmation = confirmPasswordInput.value;

        if (!confirmation) {
            matchStatus.textContent = "";
            matchStatus.className = "match-status";
            return;
        }

        if (password === confirmation) {
            matchStatus.textContent = "✓ Passwords match";
            matchStatus.className = "match-status match";
        } else {
            matchStatus.textContent = "✗ Passwords do not match";
            matchStatus.className = "match-status no-match";
        }
    }

    // LISTEN FOR PASSWORD CHANGES
    passwordInput.addEventListener("input", updatePasswordStrength);
    confirmPasswordInput.addEventListener("input", updatePasswordMatch);

    // SHOW AND HIDE PASSWORDS
    document.querySelectorAll(".toggle-password").forEach(function (button) {

        const targetId = button.getAttribute("data-target");
        const targetInput = document.getElementById(targetId);
        const icon = button.querySelector("svg");

        if (!targetInput || !icon) {
            console.error("Password toggle elements not found.");
            return;
        }

        // Initial icon: Eye with slash (password hidden)
        icon.innerHTML = `
            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
            <line x1="1" y1="1" x2="23" y2="23"/>`
        ;

        button.setAttribute("aria-label", "Show password");
        button.setAttribute("aria-pressed", "false");

        button.addEventListener("click", function () {

            const isHidden = targetInput.type === "password";

            if (isHidden) {

                // Show password
                targetInput.type = "text";

                icon.innerHTML = `
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                    <circle cx="12" cy="12" r="3"/>`
                ;

            button.setAttribute("aria-label", "Hide password");

        } else {

            // Hide password
            targetInput.type = "password";

            icon.innerHTML = `
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
                <line x1="1" y1="1" x2="23" y2="23"/>
            `;

            button.setAttribute("aria-label", "Show password");
        }

        button.setAttribute(
            "aria-pressed",
            isHidden ? "true" : "false"
        );

    });

});

    // REGISTER ACCOUNT
    registerForm.addEventListener("submit", async function (event) {

        event.preventDefault();
        clearMessage();

        const fullname = fullnameInput.value.trim();
        const email = emailInput.value.trim();
        const password = passwordInput.value;
        const confirmPassword = confirmPasswordInput.value;

        // VALIDATE FULL NAME
        if (!fullname) {
            showMessage("Please enter your full name.", "error");
            fullnameInput.focus();
            return;
        }

        // VALIDATE EMAIL
        if (!email) {
            showMessage("Please enter your email address.", "error");
            emailInput.focus();
            updateEmailStatus();
            return;
        }

        if (!isValidEmailFormat(email)) {
            showMessage(
                "Please enter a valid email address (e.g. name@gmail.com).",
                "error"
            );

            emailInput.focus();
            updateEmailStatus();
            return;
        }

        // CHECK PASSWORD MATCH
        if (password !== confirmPassword) {
            showMessage("Your passwords do not match.", "error");
            confirmPasswordInput.focus();
            return;
        }

        // CHECK PASSWORD REQUIREMENTS
        const checks = checkPasswordRequirements(password);

        if (Object.values(checks).some(function (valid) {
            return !valid;
        })) {
            showMessage(
                "Password must have at least 8 characters, one uppercase letter, one number, and one symbol.",
                "error"
            );

            passwordInput.focus();
            return;
        }

        registerButton.disabled = true;
        registerButton.textContent = "Registering...";

        try {

            // CREATE SUPABASE ACCOUNT
            const { data, error } = await supabaseClient.auth.signUp({
                email: email,
                password: password,
                options: {
                    data: {
                        full_name: fullname
                    }
                }
            });

            if (error) throw error;

            if (!data.user) {
                throw new Error("No user was returned. Please try again.");
            }

            // CHECK FOR EXISTING EMAIL
            if (
                data.user.identities &&
                data.user.identities.length === 0
            ) {
                showMessage(
                    "This email address is already registered. Please log in using your existing account.",
                    "error"
                );

                emailInput.focus();
                return;
            }

            // REDIRECT TO EMAIL VERIFICATION
            if (!data.session) {

                window.location.href =
                    "verify_email.html?email=" +
                    encodeURIComponent(email);

                return;
            }

            showMessage(
                "Account created successfully. Email verification is currently disabled in Supabase.",
                "success"
            );

        } catch (error) {

            console.error("Registration error:", error);

            showMessage(
                "Registration failed: " +
                (error.message || "Please try again."),
                "error"
            );

        } finally {

            registerButton.disabled = false;
            registerButton.textContent = "Register & Verify Email →";
        }
    });

    // INITIALIZE REGISTRATION FORM
    updatePasswordStrength();
    updatePasswordMatch();
    updateEmailStatus();

    console.log("Fit Check registration JavaScript loaded successfully.");

});