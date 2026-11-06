
const SUPABASE_URL = "https://qzbzwqmwdtwubzxnmgyo.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
    "sb_publishable_q4URHrdgijmrDR600IoBOQ_lH87NhRw";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

// ELEMENTS
const email = new URLSearchParams(window.location.search).get("email");

const emailDisplay = document.getElementById("emailDisplay");
const otpForm = document.getElementById("otpForm");
const otpMessage = document.getElementById("otpMessage");
const verifyButton = document.getElementById("verifyButton");
const resendButton = document.getElementById("resendButton");

const otpInputs = Array.from(
    document.querySelectorAll("#otpBoxes input")
);

let countdownTimer = null;

// DISPLAY EMAIL
emailDisplay.textContent = email
    ? "✉ " + email
    : "Email address missing";

// SHOW STATUS MESSAGE
function showMessage(message, success = false) {
    otpMessage.textContent = message;
    otpMessage.style.color = success ? "#168a80" : "#c62828";
    otpMessage.classList.add("visible");
}

function clearMessage() {
    otpMessage.textContent = "";
    otpMessage.classList.remove("visible");
}

// OTP INPUT: AUTO-ADVANCE, DIGITS ONLY, AND PASTE SUPPORT
otpInputs.forEach((input, index) => {

    input.addEventListener("input", () => {
        input.value = input.value.replace(/\D/g, "").slice(-1);

        clearMessage();

        if (input.value && index < otpInputs.length - 1) {
            otpInputs[index + 1].focus();
        }
    });

    input.addEventListener("keydown", event => {
        if (
            event.key === "Backspace" &&
            !input.value &&
            index > 0
        ) {
            otpInputs[index - 1].focus();
        }

        if (event.key === "ArrowLeft" && index > 0) {
            otpInputs[index - 1].focus();
        }

        if (
            event.key === "ArrowRight" &&
            index < otpInputs.length - 1
        ) {
            otpInputs[index + 1].focus();
        }
    });

    input.addEventListener("paste", event => {
        event.preventDefault();

        const digits = event.clipboardData
            .getData("text")
            .replace(/\D/g, "")
            .slice(0, 6);

        digits.split("").forEach((digit, i) => {
            if (otpInputs[i]) {
                otpInputs[i].value = digit;
            }
        });

        const nextIndex = Math.min(digits.length, 5);
        otpInputs[nextIndex].focus();

        clearMessage();
    });
});

// VERIFY EMAIL OTP
otpForm.addEventListener("submit", async event => {
    event.preventDefault();
    clearMessage();

    if (!email) {
        showMessage(
            "Email is missing. Please return to registration and try again."
        );
        return;
    }

    const token = otpInputs
        .map(input => input.value)
        .join("");

    if (!/^\d{6}$/.test(token)) {
        showMessage("Please enter all six digits of your verification code.");
        return;
    }

    verifyButton.disabled = true;
    verifyButton.textContent = "Verifying...";

    try {
        const { data, error } = await supabaseClient.auth.verifyOtp({
            email: email,
            token: token,
            type: "signup"
        });

        if (error) {
            throw error;
        }

        if (!data.user) {
            throw new Error(
                "Verification could not be completed. Please try again."
            );
        }

        // GET VERIFIED USER INFORMATION FROM SUPABASE
        const verifiedUser = data.user;

        const fullName =
            verifiedUser.user_metadata?.full_name || "Fit Check User";

        const verifiedEmail =
            verifiedUser.email || email;

        // SAVE VERIFIED USER INFORMATION
        sessionStorage.setItem("fitcheckFullName", fullName);
        sessionStorage.setItem("fitcheckEmail", verifiedEmail);

        // REDIRECT TO VERIFIED.HTML
        window.location.href = "verified.html";

    } catch (error) {
        console.error("OTP verification error:", error);

        showMessage(
            error.message || "Verification failed. Please try again."
        );

        verifyButton.disabled = false;
        verifyButton.textContent = "Verify Email →";
    }
});

// RESEND COUNTDOWN
function startCountdown() {
    clearInterval(countdownTimer);

    let countdown = 60;

    resendButton.disabled = true;
    resendButton.textContent = `Resend code (${countdown}s)`;

    countdownTimer = setInterval(() => {
        countdown--;

        if (countdown <= 0) {
            clearInterval(countdownTimer);
            countdownTimer = null;

            resendButton.disabled = false;
            resendButton.textContent = "Resend code";
        } else {
            resendButton.textContent = `Resend code (${countdown}s)`;
        }
    }, 1000);
}

// REQUEST A NEW SIGNUP OTP
resendButton.addEventListener("click", async () => {
    if (!email || resendButton.disabled) {
        return;
    }

    clearMessage();
    resendButton.disabled = true;
    resendButton.textContent = "Sending...";

    try {
        const { error } = await supabaseClient.auth.resend({
            type: "signup",
            email: email
        });

        if (error) {
            throw error;
        }

        otpInputs.forEach(input => {
            input.value = "";
        });

        otpInputs[0].focus();

        showMessage(
            "A new verification code has been requested. Check your inbox and spam folder.",
            true
        );

        startCountdown();

    } catch (error) {
        console.error("Resend OTP error:", error);

        showMessage(
            error.message || "Could not resend the code. Please try again later."
        );

        resendButton.disabled = false;
        resendButton.textContent = "Resend code";
    }
});

// INITIAL PAGE SETUP
if (email) {
    startCountdown();
    otpInputs[0].focus();
} else {
    verifyButton.disabled = true;
    resendButton.disabled = true;

    showMessage(
        "No email address was provided. Please return to registration."
    );
}