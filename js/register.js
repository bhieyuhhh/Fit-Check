
"use strict";

// SUPABASE CONNECTION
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

// PASSWORD STRENGTH ELEMENTS
const strengthLabel = document.getElementById("strengthLabel");
const strengthBars = document.querySelectorAll(".strength-bar");

const requirements = {
    length: document.getElementById("reqLength"),
    number: document.getElementById("reqNumber"),
    uppercase: document.getElementById("reqUppercase"),
    symbol: document.getElementById("reqSymbol")
};

// OTHER ELEMENTS
const matchStatus = document.getElementById("matchStatus");
const formMessage = document.getElementById("formMessage");

// SHOW MESSAGE
function showMessage(message, type) {
    formMessage.textContent = message;
    formMessage.className = "form-message visible " + type;
}

// CLEAR MESSAGE
function clearMessage() {
    formMessage.textContent = "";
    formMessage.className = "form-message";
}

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

    Object.keys(checks).forEach(function(key) {
        const passed = checks[key];

        requirements[key].textContent =
            (passed ? "✓ " : "○ ") + labels[key];

        requirements[key].classList.toggle("valid", passed);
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

    strengthBars.forEach(function(bar, index) {
        bar.classList.toggle("filled", index < filledBars);
    });

    strengthLabel.textContent = strength;

    if (score === 4) {
        strengthLabel.style.color = "#087f73";
        strengthLabel.style.background = "#a1f3e7";
    } else if (score >= 2) {
        strengthLabel.style.color = "#8a6500";
        strengthLabel.style.background = "#fff0bd";
    } else {
        strengthLabel.style.color = "#c62828";
        strengthLabel.style.background = "#fbdada";
    }

    updatePasswordMatch();
}

// CHECK PASSWORD MATCH
function updatePasswordMatch() {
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

// PASSWORD INPUT EVENTS
passwordInput.addEventListener("input", updatePasswordStrength);
confirmPasswordInput.addEventListener("input", updatePasswordMatch);

// SHOW / HIDE PASSWORD
document.querySelectorAll(".toggle-password").forEach(function(button) {
    button.addEventListener("click", function() {
        const targetId = button.getAttribute("data-target");
        const targetInput = document.getElementById(targetId);

        if (!targetInput) return;

        const isPassword = targetInput.type === "password";
        targetInput.type = isPassword ? "text" : "password";

        button.setAttribute(
            "aria-label",
            isPassword ? "Hide password" : "Show password"
        );
    });
});

// REGISTER ACCOUNT
registerForm.addEventListener("submit", async function(event) {
    event.preventDefault();
    clearMessage();

    const fullname = fullnameInput.value.trim();
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    const confirmPassword = confirmPasswordInput.value;

    if (!fullname) {
        showMessage("Please enter your full name.", "error");
        fullnameInput.focus();
        return;
    }

    if (!email) {
        showMessage("Please enter your email address.", "error");
        emailInput.focus();
        return;
    }

    if (password !== confirmPassword) {
        showMessage("Your passwords do not match.", "error");
        confirmPasswordInput.focus();
        return;
    }

    const checks = checkPasswordRequirements(password);

    if (Object.values(checks).some(function(valid) {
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
        const { data, error } = await supabaseClient.auth.signUp({
            email: email,
            password: password,
            options: {
                data: {
                    full_name: fullname
                }
            }
        });

        if (error) {
            throw error;
        }

        if (!data.user) {
            throw new Error("No user was returned. Please try again.");
        }

        // REDIRECT TO OTP PAGE IF EMAIL VERIFICATION IS REQUIRED
        if (!data.session) {
            window.location.href =
                "otp.html?email=" + encodeURIComponent(email);
            return;
        }

        showMessage(
            "Account created successfully. Email verification is currently disabled in Supabase.",
            "success"
        );

        registerButton.disabled = false;
        registerButton.textContent = "Register & Verify Email →";

    } catch (error) {
        console.error("Registration error:", error);

        showMessage(
            "Registration failed: " + (error.message || "Please try again."),
            "error"
        );

        registerButton.disabled = false;
        registerButton.textContent = "Register & Verify Email →";
    }
});