
"use strict";

// SUPABASE CONFIGURATION

const SUPABASE_URL = "https://qzbzwqmwdtwubzxnmgyo.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
    "sb_publishable_q4URHrdgijmrDR600IoBOQ_lH87NhRw";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

// HTML ELEMENTS

const loginForm = document.getElementById("loginForm");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");

const loginButton = document.getElementById("loginButton");
const googleLoginButton = document.getElementById("googleLoginButton");
const loginMessage = document.getElementById("loginMessage");

const togglePassword = document.getElementById("togglePassword");
const eyeIcon = document.getElementById("eyeIcon");

// DISPLAY MESSAGE

function showMessage(message, isError = true) {
    if (!loginMessage) return;

    loginMessage.textContent = message;
    loginMessage.style.color = isError ? "#c62828" : "#168a80";
    loginMessage.classList.add("visible");
}

function clearMessage() {
    if (!loginMessage) return;

    loginMessage.textContent = "";
    loginMessage.classList.remove("visible");
}


// GET USER ROLE AND DETERMINE DASHBOARD

async function redirectUserByRole(userId) {

    const { data: profile, error } = await supabaseClient
        .from("profiles")
        .select("role")
        .eq("id", userId)
        .single();

    if (error || !profile) {
        console.error("Unable to retrieve user role:", error);

        await supabaseClient.auth.signOut();

        throw new Error(
            "Unable to verify your account permissions. Please try again."
        );
    }

    if (profile.role === "admin") {
        window.location.href = "/admin_dashboard.html";
    } else if (profile.role === "user") {
        window.location.href = "/user_dashboard.html";
    } else {
        await supabaseClient.auth.signOut();

        throw new Error("Invalid account role.");
    }
}

// SHOW OR HIDE PASSWORD
if (passwordInput && togglePassword && eyeIcon) {

    // Initial icon: Eye with slash (password hidden)
    eyeIcon.innerHTML = `
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
        <line x1="1" y1="1" x2="23" y2="23"/>
    `;

    togglePassword.addEventListener("click", function () {

        const passwordIsHidden = passwordInput.type === "password";

        if (passwordIsHidden) {

            // Show password
            passwordInput.type = "text";

            eyeIcon.innerHTML = `
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                <circle cx="12" cy="12" r="3"/>
            `;

            togglePassword.setAttribute("aria-label", "Hide password");
            togglePassword.setAttribute("aria-pressed", "true");

        } else {

            // Hide password
            passwordInput.type = "password";

            eyeIcon.innerHTML = `
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
                <line x1="1" y1="1" x2="23" y2="23"/>
            `;

            togglePassword.setAttribute("aria-label", "Show password");
            togglePassword.setAttribute("aria-pressed", "false");
        }
    });

} else {
    console.error("Password toggle elements not found.");
}

// EMAIL AND PASSWORD LOGIN

if (loginForm) {

    loginForm.addEventListener("submit", async function (event) {

        event.preventDefault();
        clearMessage();

        const email = emailInput.value.trim();
        const password = passwordInput.value;

        if (!email || !password) {
            showMessage("Please enter your email address and password.");
            return;
        }

        loginButton.disabled = true;
        loginButton.textContent = "Logging in...";

        try {

            const { data, error } = await supabaseClient.auth.signInWithPassword({
                email: email,
                password: password
            });

            if (error) {
                throw error;
            }

            if (!data.session) {
                throw new Error("Login could not be completed. Please try again.");
            }

            // REDIRECT BASED ON ACCOUNT ROLE
            await redirectUserByRole(data.user.id);

        } catch (error) {

            console.error("Login error:", error);

            if (error.message === "Invalid login credentials") {
                showMessage("Incorrect email or password. Please try again.");
            } else {
                showMessage(error.message || "Something went wrong. Please try again.");
            }

            loginButton.disabled = false;
            loginButton.textContent = "Log In →";
        }
    });

} else {
    console.error("Login form not found.");
}


// GOOGLE SIGN-IN

if (googleLoginButton) {

    googleLoginButton.addEventListener("click", async function () {

        clearMessage();

        googleLoginButton.disabled = true;
        googleLoginButton.textContent = "Connecting to Google...";

        try {

            const redirectURL = "https://tryfitcheck.lol/auth_callback.html";

            const { error } = await supabaseClient.auth.signInWithOAuth({
                provider: "google",
                options: {
                    redirectTo: redirectURL
                }
            });

            if (error) {
                throw error;
            }

        } catch (error) {

            console.error("Google sign-in error:", error);

            showMessage(
                error.message || "Unable to connect to Google. Please try again."
            );

            resetGoogleButton();
        }
    });

} else {
    console.error("Google login button not found.");
}

// RESET GOOGLE BUTTON

function resetGoogleButton() {

    if (!googleLoginButton) return;

    googleLoginButton.disabled = false;

    googleLoginButton.innerHTML = `
        <img src="icons/google.png" alt="" class="google-icon">
        Continue with Google
    `;
}