const supabaseClient = window.supabase.createClient(
    "https://qzbzwqmwdtwubzxnmgyo.supabase.co",
    "sb_publishable_q4URHrdgijmrDR600IoBOQ_lH87NhRw"
);

const registerForm = document.getElementById("registerForm");
const fullnameInput = document.getElementById("fullname");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const confirmPasswordInput = document.getElementById("confirm-password");
const registerButton = document.getElementById("registerButton");

const strengthLabel = document.getElementById("strengthLabel");
const strengthBars = document.querySelectorAll(".strength-bar");
const matchStatus = document.getElementById("matchStatus");
const formMessage = document.getElementById("formMessage");

const requirements = {
    length: document.getElementById("reqLength"),
    number: document.getElementById("reqNumber"),
    uppercase: document.getElementById("reqUppercase"),
    symbol: document.getElementById("reqSymbol")
};

function showMessage(message, type) {
    formMessage.textContent = message;
    formMessage.className = "form-message visible " + type;
}

function clearMessage() {
    formMessage.textContent = "";
    formMessage.className = "form-message";
}

function checkPasswordRequirements(password) {
    return {
        length: password.length >= 8,
        number: /[0-9]/.test(password),
        uppercase: /[A-Z]/.test(password),
        symbol: /[^A-Za-z0-9]/.test(password)
    };
}

function updatePasswordStrength() {
    const password = passwordInput.value;
    const checks = checkPasswordRequirements(password);

    const labels = {
        length: "8+ characters",
        number: "1+ numeric digit",
        uppercase: "1+ uppercase letter",
        symbol: "1+ symbol (!@#$%)"
    };

    Object.keys(checks).forEach(key => {
        requirements[key].textContent =
            (checks[key] ? "✓ " : "○ ") + labels[key];

        requirements[key].classList.toggle("valid", checks[key]);
    });

    const score = Object.values(checks).filter(Boolean).length;

    strengthBars.forEach((bar, index) => {
        bar.classList.toggle("filled", index < Math.min(score, 3));
    });

    if (!password) {
        strengthLabel.textContent = "ENTER PASSWORD";
    } else if (score <= 1) {
        strengthLabel.textContent = "WEAK";
    } else if (score <= 3) {
        strengthLabel.textContent = "MEDIUM";
    } else {
        strengthLabel.textContent = "STRONG";
    }

    strengthLabel.style.color =
        score === 4 ? "#087f73" : score >= 2 ? "#8a6500" : "#c62828";

    strengthLabel.style.background =
        score === 4 ? "#a1f3e7" : score >= 2 ? "#fff0bd" : "#fbdada";

    updatePasswordMatch();
}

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

passwordInput.addEventListener("input", updatePasswordStrength);
confirmPasswordInput.addEventListener("input", updatePasswordMatch);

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

    if (password !== confirmPassword) {
        showMessage("Your passwords do not match.", "error");
        confirmPasswordInput.focus();
        return;
    }

    const checks = checkPasswordRequirements(password);

    if (Object.values(checks).some(valid => !valid)) {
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

        /*
         * With email confirmation enabled, Supabase normally
         * returns a user without an active session.
         */
        if (!data.session) {
            window.location.href =
                "otp.html?email=" + encodeURIComponent(email);
            return;
        }

        /*
         * A session can indicate that email confirmation is
         * disabled. Do not assume the email was verified.
         */
        showMessage(
            "Your account was created, but email verification may be disabled in Supabase. Please check your authentication settings.",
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