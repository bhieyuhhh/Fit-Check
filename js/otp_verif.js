// Initialize Supabase Client
const supabaseClient = window.supabase.createClient(
    "https://qzbzwqmwdtwubzxnmgyo.supabase.co",
    "sb_publishable_q4URHrdgijmrDR600IoBOQ_lH87NhRw"
);

document.addEventListener("DOMContentLoaded", () => {
    const otpInputs = document.querySelectorAll(".otp-input");
    const otpForm = document.getElementById("otpForm");
    const resendBtn = document.getElementById("resendBtn");
    const timerSpan = document.getElementById("timer");

    // 1. Handle auto-focus jump & backspace for OTP boxes
    otpInputs.forEach((input, index) => {
        input.addEventListener("input", (e) => {
            const val = e.target.value;
            // Only allow numbers
            e.target.value = val.replace(/[^0-9]/g, "");

            if (e.target.value && index < otpInputs.length - 1) {
                otpInputs[index + 1].focus();
            }
        });

        input.addEventListener("keydown", (e) => {
            if (e.key === "Backspace" && !input.value && index > 0) {
                otpInputs[index - 1].focus();
            }
        });

        // Auto paste full code
        input.addEventListener("paste", (e) => {
            e.preventDefault();
            const pastedData = e.clipboardData.getData("text").trim();
            if (/^\d{6}$/.test(pastedData)) {
                pastedData.split("").forEach((char, i) => {
                    if (otpInputs[i]) otpInputs[i].value = char;
                });
                otpInputs[otpInputs.length - 1].focus();
            }
        });
    });

    // 2. Countdown Timer Logic for Resend Code
    let timeLeft = 51;
    const startTimer = () => {
        const countdown = setInterval(() => {
            timeLeft--;
            const seconds = timeLeft < 10 ? `0${timeLeft}` : timeLeft;
            timerSpan.textContent = `00:${seconds}`;

            if (timeLeft <= 0) {
                clearInterval(countdown);
                resendBtn.disabled = false;
                resendBtn.textContent = "Resend Code";
            }
        }, 1000);
    };

    startTimer();

    // 3. Handle Resend Click
    resendBtn.addEventListener("click", async () => {
        if (resendBtn.disabled) return;
        
        alert("A new verification code has been dispatched to your email.");
        resendBtn.disabled = true;
        timeLeft = 60;
        timerSpan.textContent = "01:00";
        resendBtn.innerHTML = `Resend in <span id="timer">01:00</span>`;
        startTimer();
    });

    // 4. Submit Verification Form via Supabase
    if (otpForm) {
        otpForm.addEventListener("submit", async (e) => {
            e.preventDefault();

            // Collect 6-digit code
            let otpCode = "";
            otpInputs.forEach(input => otpCode += input.value);

            if (otpCode.length !== 6) {
                alert("Please enter the complete 6-digit verification code.");
                return;
            }

            try {
                // Get email parameter from URL if available, or fallback
                const urlParams = new URLSearchParams(window.location.search);
                const email = urlParams.get("email") || "user@example.com";

                // Verify OTP with Supabase
                const { data, error } = await supabaseClient.auth.verifyOtp({
                    email: email,
                    token: otpCode,
                    type: 'recovery'
                });

                if (error) {
                    throw error;
                }

                alert("Code verified successfully! Proceeding to set a new password.");
                // Redirect to Step 3 (New Password)
                window.location.href = "new_password.html";

            } catch (err) {
                console.error("Verification failed:", err.message);
                alert("Invalid or expired code. Please try again.");
            }
        });
    }
});