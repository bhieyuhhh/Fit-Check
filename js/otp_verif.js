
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
document.addEventListener("DOMContentLoaded", () => {

    const otpInputs = document.querySelectorAll(".otp-input");
    const otpForm = document.getElementById("otpForm");
    const resendBtn = document.getElementById("resendBtn");
    const userEmail = document.getElementById("userEmail");
    const submitBtn = otpForm?.querySelector(".submit-btn");

    const urlParams = new URLSearchParams(window.location.search);

    const email = urlParams.get("email");
    const flow = urlParams.get("flow");

    // RECOVERY PAGE ONLY

    if (!email || flow !== "recovery") {
        alert("Invalid password recovery session. Please try again.");
        window.location.href = "forgot_pass.html";
        return;
    }

    // DISPLAY EMAIL

    if (userEmail) {
        userEmail.textContent = email;
    }

    // OTP INPUT HANDLING
    otpInputs.forEach((input, index) => {

        input.addEventListener("input", (event) => {

            input.value = input.value.replace(/[^0-9]/g, "").slice(0, 1);

            if (input.value && index < otpInputs.length - 1) {
                otpInputs[index + 1].focus();
            }

        });

        input.addEventListener("keydown", (event) => {

            if (
                event.key === "Backspace" &&
                !input.value &&
                index > 0
            ) {
                otpInputs[index - 1].focus();
            }

        });

        input.addEventListener("paste", (event) => {

            event.preventDefault();

            const pastedData = event.clipboardData
                .getData("text")
                .replace(/[^0-9]/g, "")
                .slice(0, 6);

            pastedData.split("").forEach((digit, i) => {
                if (otpInputs[i]) {
                    otpInputs[i].value = digit;
                }
            });

            const nextEmpty = [...otpInputs].find(
                input => !input.value
            );

            (nextEmpty || otpInputs[otpInputs.length - 1]).focus();

        });

    });

    // COUNTDOWN TIMER

    let timeLeft = 51;
    let countdown;

    function updateTimer() {

        const timerSpan = document.getElementById("timer");

        if (timerSpan) {

            const minutes = String(
                Math.floor(timeLeft / 60)
            ).padStart(2, "0");

            const seconds = String(
                timeLeft % 60
            ).padStart(2, "0");

            timerSpan.textContent = `${minutes}:${seconds}`;

        }

    }

    function startTimer() {

        clearInterval(countdown);

        resendBtn.disabled = true;

        resendBtn.innerHTML =
            'Resend in <span id="timer">00:51</span>';

        updateTimer();

        countdown = setInterval(() => {

            timeLeft--;

            updateTimer();

            if (timeLeft <= 0) {

                clearInterval(countdown);

                resendBtn.disabled = false;
                resendBtn.textContent = "Resend Code";

            }

        }, 1000);

    }

    startTimer();

    // RESEND RECOVERY CODE
    resendBtn.addEventListener("click", async () => {

        if (resendBtn.disabled) return;

        resendBtn.disabled = true;
        resendBtn.textContent = "Sending...";

        try {

            const { error } =
                await supabaseClient.auth.resetPasswordForEmail(email);

            if (error) {
                throw error;
            }

            otpInputs.forEach(input => input.value = "");

            timeLeft = 51;
            startTimer();

            otpInputs[0].focus();

            alert("A new recovery code has been sent. Please check your inbox.");

        } catch (error) {

            console.error("Resend error:", error);

            resendBtn.disabled = false;
            resendBtn.textContent = "Resend Code";

            alert(error.message || "Unable to resend recovery code.");

        }

    });

    // VERIFY RECOVERY OTP
    if (otpForm) {

        otpForm.addEventListener("submit", async (event) => {

            event.preventDefault();

            const otpCode = [...otpInputs]
                .map(input => input.value)
                .join("");

            if (!/^\d{6}$/.test(otpCode)) {

                alert("Please enter the complete 6-digit verification code.");
                return;

            }

            submitBtn.disabled = true;
            submitBtn.textContent = "Verifying...";

            try {

                const { data, error } =
                    await supabaseClient.auth.verifyOtp({

                        email: email,
                        token: otpCode,
                        type: "recovery"

                    });

                if (error) {
                    throw error;
                }

                if (!data.session) {
                    throw new Error("Recovery session could not be created.");
                }

                alert(
                    "Recovery code verified successfully! You can now create your new password."
                );

                // GO TO NEW PASSWORD PAGE

                window.location.href = "new_password.html";

            } catch (error) {

                console.error("OTP verification error:", error);

                alert(
                    error.message || "Invalid or expired code. Please try again."
                );

                submitBtn.disabled = false;
                submitBtn.textContent = "Verify Code →";

            }

        });

    }

});
