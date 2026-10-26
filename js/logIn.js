
/* ========================================
   SUPABASE CONFIGURATION
======================================== */

const SUPABASE_URL = "https://qzbzwqmwdtwubzxnmgyo.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
    "sb_publishable_q4URHrdgijmrDR600IoBOQ_lH87NhRw";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);


/* ========================================
   HTML ELEMENTS
======================================== */

const loginForm = document.getElementById("loginForm");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const loginButton = document.getElementById("loginButton");
const googleLoginButton = document.getElementById("googleLoginButton");
const loginMessage = document.getElementById("loginMessage");

const togglePassword = document.getElementById("togglePassword");
const eyeIcon = document.getElementById("eyeIcon");


/* ========================================
   DISPLAY MESSAGE
======================================== */

function showMessage(message, isError = true) {
    loginMessage.textContent = message;
    loginMessage.style.color = isError ? "#c62828" : "#168a80";
    loginMessage.classList.add("visible");
}

function clearMessage() {
    loginMessage.textContent = "";
    loginMessage.classList.remove("visible");
}


/* ========================================
   SHOW / HIDE PASSWORD
======================================== */

if (passwordInput && togglePassword && eyeIcon) {

    togglePassword.addEventListener("click", function () {

        const passwordIsHidden = passwordInput.type === "password";

        // Reveal or hide the password
        passwordInput.type = passwordIsHidden ? "text" : "password";

        // Change the SVG eye icon without using PNG files
        if (passwordIsHidden) {

            // Crossed-out eye when password is visible
            eyeIcon.innerHTML = `
                <path d="M3 3l18 18"/>
                <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/>
                <path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a16 16 0 0 1-3.1 3.8"/>
                <path d="M6.2 6.2C3.5 8 2 12 2 12s3.6 7 10 7c1.2 0 2.3-.2 3.3-.6"/>
            `;

            togglePassword.setAttribute("aria-label", "Hide password");
            togglePassword.setAttribute("aria-pressed", "true");

        } else {

            // Normal eye when password is hidden
            eyeIcon.innerHTML = `
                <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z"/>
                <circle cx="12" cy="12" r="3"/>
            `;

            togglePassword.setAttribute("aria-label", "Show password");
            togglePassword.setAttribute("aria-pressed", "false");
        }
    });

} else {
    console.error(
        "Password toggle setup failed. Check the IDs: password, togglePassword, eyeIcon."
    );
}


/* ========================================
   EMAIL AND PASSWORD LOGIN
======================================== */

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
            showMessage(
                error.message === "Invalid login credentials"
                    ? "Incorrect email or password. Please try again."
                    : error.message
            );
            return;
        }

        if (data.session) {
            showMessage("Login successful! Redirecting...", false);

            window.location.href = new URL(
                "dashboard.html",
                window.location.href
            ).href;

        } else {
            showMessage("Login could not be completed. Please try again.");
        }

    } catch (error) {
        console.error("Login error:", error);
        showMessage("Something went wrong. Please try again.");

    } finally {
        loginButton.disabled = false;
        loginButton.textContent = "Log In →";
    }
});


/* ========================================
   GOOGLE SIGN-IN
======================================== */

googleLoginButton.addEventListener("click", async function () {
    clearMessage();

    googleLoginButton.disabled = true;
    googleLoginButton.textContent = "Connecting to Google...";

    try {
        const redirectURL = new URL(
            "dashboard.html",
            window.location.href
        ).href;

        const { error } = await supabaseClient.auth.signInWithOAuth({
            provider: "google",
            options: {
                redirectTo: redirectURL
            }
        });

        if (error) {
            showMessage(error.message);
            resetGoogleButton();
        }

    } catch (error) {
        console.error("Google sign-in error:", error);
        showMessage("Unable to connect to Google. Please try again.");
        resetGoogleButton();
    }
});

function resetGoogleButton() {
    googleLoginButton.disabled = false;

    googleLoginButton.innerHTML = `
        <img src="icons/google.png" alt="" class="google-icon">
        Continue with Google
    `;
}