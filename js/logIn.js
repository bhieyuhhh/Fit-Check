const SUPABASE_URL = "https://qzbzwqmwdtwubzxnmgyo.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_q4URHrdgijmrDR600IoBOQ_lH87NhRw";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

const loginForm = document.getElementById("loginForm");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const loginButton = document.getElementById("loginButton");
const googleLoginButton = document.getElementById("googleLoginButton");
const loginMessage = document.getElementById("loginMessage");

function showMessage(message, isError = true) {
    loginMessage.textContent = message;
    loginMessage.style.color = isError ? "#c62828" : "#168a80";
    loginMessage.classList.add("visible");
}

function clearMessage() {
    loginMessage.textContent = "";
    loginMessage.classList.remove("visible");
}

// EMAIL AND PASSWORD LOGIN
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

            // Change this if your actual dashboard filename is different.
            window.location.href = "dashboard.html";
        } else {
            showMessage("Login could not be completed. Please try again.");
        }

    } catch (error) {
        showMessage("Something went wrong. Please try again.");
        console.error("Login error:", error);

    } finally {
        loginButton.disabled = false;
        loginButton.textContent = "Log In →";
    }
});

// GOOGLE SIGN-IN
googleLoginButton.addEventListener("click", async function () {
    clearMessage();

    googleLoginButton.disabled = true;
    googleLoginButton.textContent = "Connecting to Google...";

    try {
        const { error } = await supabaseClient.auth.signInWithOAuth({
            provider: "google",
            options: {
                redirectTo: window.location.origin + "/dashboard.html"
            }
        });

        if (error) {
            showMessage(error.message);
            googleLoginButton.disabled = false;
            googleLoginButton.innerHTML =
                '<span class="google-icon">G</span> Continue with Google';
        }

    } catch (error) {
        showMessage("Unable to connect to Google. Please try again.");
        console.error("Google sign-in error:", error);

        googleLoginButton.disabled = false;
        googleLoginButton.innerHTML =
            '<span class="google-icon">G</span> Continue with Google';
    }
});