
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
const resetForm = document.getElementById("resetForm");
const emailInput = document.getElementById("email");
const submitButton = document.querySelector(".submit-btn");

// PASSWORD RECOVERY
if (resetForm) {

    resetForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const email = emailInput.value.trim();

        if (!email) {
            alert("Please enter your email address.");
            return;
        }

        // Disable button while processing

        submitButton.disabled = true;
        submitButton.textContent = "Sending Recovery Code...";

        try {

            // REQUEST PASSWORD RECOVERY OTP

            const { error } =
                await supabaseClient.auth.resetPasswordForEmail(email);

            if (error) {
                throw error;
            }

            // SHOW SUCCESS MESSAGE

            alert(
                "If an account exists for this email, a recovery code will be sent. Please check your inbox."
            );

            // REDIRECT TO OTP VERIFICATION PAGE

            window.location.href =
                "otp-verification.html?email=" +
                encodeURIComponent(email) +
                "&flow=recovery";

        } catch (error) {

            console.error("Password recovery error:", error);

            alert(
                error.message ||
                "Unable to send recovery code. Please try again."
            );

            // RESTORE BUTTON
            submitButton.disabled = false;
            submitButton.textContent = "Send Recovery Code →";

        }

    });

} else {

    console.error("Password recovery form not found.");

}
