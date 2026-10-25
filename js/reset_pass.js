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
    const strengthBadge = document.getElementById("strengthBadge");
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

    // 1. Password Visibility Toggle Function
    const toggleVisibility = (inputEl, buttonEl) => {
        const isPassword = inputEl.getAttribute("type") === "password";
        if (isPassword) {
            inputEl.setAttribute("type", "text");
            buttonEl.innerHTML = openEyeSVG;
        } else {
            inputEl.setAttribute("type", "password");
            buttonEl.innerHTML = eyeSlashSVG;
        }
    };

    if (toggleNewPasswordBtn) {
        toggleNewPasswordBtn.innerHTML = eyeSlashSVG;
        toggleNewPasswordBtn.addEventListener("click", () => toggleVisibility(newPasswordInput, toggleNewPasswordBtn));
    }

    if (toggleConfirmPasswordBtn) {
        toggleConfirmPasswordBtn.innerHTML = eyeSlashSVG;
        toggleConfirmPasswordBtn.addEventListener("click", () => toggleVisibility(confirmPasswordInput, toggleConfirmPasswordBtn));
    }

    // 2. Real-time Password Complexity Audit & Strength Label Updates
    const validatePassword = () => {
        const val = newPasswordInput.value;

        const isMinLength = val.length >= 8;
        const hasNumOrSpecial = /[\d!@#$%^&*(),.?":{}|<>]/.test(val);
        const hasUppercase = /[A-Z]/.test(val);

        // Update Checklist Status
        updateCheckItem(ruleLength, isMinLength);
        updateCheckItem(ruleNumber, hasNumOrSpecial);
        updateCheckItem(ruleUppercase, hasUppercase);

        // Calculate Score (0 to 3)
        let validCount = 0;
        if (isMinLength) validCount++;
        if (hasNumOrSpecial) validCount++;
        if (hasUppercase) validCount++;

        // Update Meter Bars & Strength Label Text/Color
        meterBars.forEach((bar, index) => {
            if (index < validCount && val.length > 0) {
                bar.classList.add("active");
            } else {
                bar.classList.remove("active");
            }
        });

        if (val.length === 0) {
            strengthBadge.textContent = "";
            strengthBadge.style.display = "none";
        } else {
            strengthBadge.style.display = "inline-block";
            if (validCount === 1) {
                strengthBadge.textContent = "WEAK";
                strengthBadge.style.background = "#fee2e2";
                strengthBadge.style.color = "#dc2626";
            } else if (validCount === 2) {
                strengthBadge.textContent = "MEDIUM";
                strengthBadge.style.background = "#fef3c7";
                strengthBadge.style.color = "#d97706";
            } else if (validCount === 3 && val.length < 12) {
                strengthBadge.textContent = "STRONG";
                strengthBadge.style.background = "#d1fae5";
                strengthBadge.style.color = "#059669";
            } else if (validCount === 3 && val.length >= 12) {
                strengthBadge.textContent = "VERY STRONG";
                strengthBadge.style.background = "#ccfbf1";
                strengthBadge.style.color = "#0f766e";
            }
        }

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

    // 4. Submit New Password Validation & Supabase Integration
    if (resetPasswordForm) {
        resetPasswordForm.addEventListener("submit", async (e) => {
            e.preventDefault();

            const password = newPasswordInput.value;
            const confirmPassword = confirmPasswordInput.value;

            const isMinLength = password.length >= 8;
            const hasNumOrSpecial = /[\d!@#$%^&*(),.?":{}|<>]/.test(password);
            const hasUppercase = /[A-Z]/.test(password);

            // Strict checking: I-block kung kulang ang requirements para maging STRONG/VERY STRONG
            if (!isMinLength || !hasNumOrSpecial || !hasUppercase) {
                alert("Palihug pagbutang og mas lig-on nga password. Kinahanglan kini moabot sa STRONG o VERY STRONG nga lebel ug mosunod sa Complexity Audit.");
                return;
            }

            if (password !== confirmPassword) {
                alert("Dili pareho ang mga password. Palihug susihon pag-usab.");
                return;
            }

            try {
                const { data, error } = await supabaseClient.auth.updateUser({
                    password: password
                });

                if (error) {
                    throw error;
                }

                alert("Naka-update na ang imong password! Gi-redirect ka karon sa login page...");
                window.location.href = "login.html";

            } catch (err) {
                console.error("Wala nagmadaugon ang pag-usab sa password:", err.message);
                alert("Wala nahinayon ang pag-update sa password: " + err.message);
            }
        });
    }
});