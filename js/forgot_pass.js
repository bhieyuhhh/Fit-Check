// Initialize Supabase Client
const supabaseClient = window.supabase.createClient(
    "https://qzbzwqmwdtwubzxnmgyo.supabase.co",
    "sb_publishable_q4URHrdgijmrDR600IoBOQ_lH87NhRw"
);

document.addEventListener("DOMContentLoaded", () => {
    const resetForm = document.getElementById("resetForm");

    if (resetForm) {
        resetForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const email = document.getElementById("email").value.trim();

            if (!email) {
                alert("Please enter a valid email address.");
                return;
            }

            try {
                // Request password reset email via Supabase Auth
                const { data, error } = await supabaseClient.auth.resetPasswordForEmail(email, {
                    redirectTo: window.location.origin + '/otp-verification.html',
                });

                if (error) {
                    throw error;
                }

                alert(`Recovery code dispatched to ${email}. Please check your inbox.`);
            } catch (err) {
                console.error("Error sending recovery code:", err.message);
                alert("An error occurred: " + err.message);
            }
        });
    }
});