// Initialize Supabase Client
const supabaseClient = window.supabase.createClient(
    "https://qzbzwqmwdtwubzxnmgyo.supabase.co",
    "sb_publishable_q4URHrdgijmrDR600IoBOQ_lH87NhRw"
);

document.addEventListener("DOMContentLoaded", () => {
    const newPasswordInput = document.getElementById("newPassword");
    const confirmPasswordInput = document.getElementById("confirmPassword");
    const toggleNewPasswordBtn = document.getElementById("toggleNewPassword");
    const toggleConfirmPasswordBtn = document.getElementById("toggleConfirmPassword");
    const resetPasswordForm = document.getElementById("resetPasswordForm");

    const ruleLength = document.getElementById("ruleLength");
    const ruleNumber = document.getElementById("ruleNumber");
    const ruleUppercase = document.getElementById("ruleUppercase");
    const matchBadge = document.getElementById("matchBadge");
    const meterBars = document.querySelectorAll(".meter-bar");

    // SVG Icon Paths for Open Eye & Eye Slash (Hidden Eye)
    const openEyeSVG = `
        <svg class="eye-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
            <circle cx="12" cy="12" r="3"></circle>
        </svg>
    `;

    const eyeSlashSVG = `
        <svg class="eye-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
            <line x1="1" y1="1" x2="23" y2="23"></line>
        </svg>
    `;

    // 1. Password Visibility Toggle Function (Swaps Input Type & Eye Icon)
    const toggleVisibility = (inputEl, buttonEl) => {
        const isPassword = inputEl.getAttribute("type") === "password";
        if (isPassword) {
            inputEl.setAttribute("type", "text");
            buttonEl.innerHTML = openEyeSVG; // Show Open Eye Icon when text is visible
        } else {
            inputEl.setAttribute("type", "password");
            buttonEl.innerHTML = eyeSlashSVG; // Show Eye Slash Icon when text is hidden
        }
    };

    // Set initial icon state to hidden eye-slash
    if (toggleNewPasswordBtn) {
        toggleNewPasswordBtn.innerHTML = eyeSlashSVG;
        toggleNewPasswordBtn.addEventListener("click", () => toggleVisibility(newPasswordInput, toggleNewPasswordBtn));
    }

    if (toggleConfirmPasswordBtn) {
        toggleConfirmPasswordBtn.innerHTML = eyeSlashSVG;
        toggleConfirmPasswordBtn.addEventListener("click", () => toggleVisibility(confirmPasswordInput, toggleConfirmPasswordBtn));
    }

    // 2. Real-time Password Complexity Audit & Meter Updates
    const validatePassword = () => {
        const val = newPasswordInput.value;

        const isMinLength = val.length >= 8;
        const hasNumOrSpecial = /[\d!@#$%^&*(),.?":{}|<>]/.test(val);
        const hasUppercase = /[A-Z]/.test(val);

        // Update Checklist Status
        updateCheckItem(ruleLength, isMinLength);
        updateCheckItem(ruleNumber, hasNumOrSpecial);
        updateCheckItem(ruleUppercase, hasUppercase);

        // Update Meter Strength
        let validCount = 0;
        if (isMinLength) validCount++;
        if (hasNumOrSpecial) validCount++;
        if (hasUppercase) validCount++;

        meterBars.forEach((bar, index) => {
            if (index <= validCount && val.length > 0) {
                bar.classList.add("active");
            } else {
                bar.classList.remove("active");
            }
        });

        checkMatch();
    };

    const updateCheckItem = (element, isValid) => {
        if (isValid) {
            element.classList.add("valid");
            element.querySelector(".check-icon").textContent = "✓";
        } else {
            element.classList.remove("valid");
            element.querySelector(".check-icon").textContent = "•";
        }
    };

    // 3. Confirm Password Matching Audit
    const checkMatch = () => {
        const val = newPasswordInput.value;
        const confirmVal = confirmPasswordInput.value;

        if (confirmVal.length > 0 && val === confirmVal) {
            matchBadge.style.display = "inline-block";
            matchBadge.textContent = "✓ Passwords match";
            matchBadge.style.color = "#0d9488";
        } else if (confirmVal.length > 0) {
            matchBadge.style.display = "inline-block";
            matchBadge.textContent = "✕ Passwords do not match";
            matchBadge.style.color = "#ef4444";
        } else {
            matchBadge.style.display = "none";
        }
    };

    newPasswordInput.addEventListener("input", validatePassword);
    confirmPasswordInput.addEventListener("input", checkMatch);

    // Initial check
    validatePassword();

    // 4. Submit New Password via Supabase
    if (resetPasswordForm) {
        resetPasswordForm.addEventListener("submit", async (e) => {
            e.preventDefault();

            const password = newPasswordInput.value;
            const confirmPassword = confirmPasswordInput.value;

            if (password !== confirmPassword) {
                alert("Passwords do not match. Please verify both fields.");
                return;
            }

            try {
                // Update password with Supabase Auth
                const { data, error } = await supabaseClient.auth.updateUser({
                    password: password
                });

                if (error) {
                    throw error;
                }

                alert("Password updated successfully! Redirecting to login page...");
                window.location.href = "login.html";

            } catch (err) {
                console.error("Password reset failed:", err.message);
                alert("Failed to update password: " + err.message);
            }
        });
    }
});