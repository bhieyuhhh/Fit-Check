const params = new URLSearchParams(window.location.search);
const email = params.get("email");

const userInitials = document.getElementById("userInitials");
const userName = document.getElementById("userName");
const userEmail = document.getElementById("userEmail");
const loginButton = document.getElementById("loginButton");

// DISPLAY USER INFORMATION
if (email) {
    userEmail.textContent = email;

    // Display the part of the email before @ as the username.
    const username = email.split("@")[0];

    userName.textContent = username;

    // Generate initials from the username.
    const initials = username
        .replace(/[^a-zA-Z0-9 ]/g, " ")
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .map(word => word[0])
        .join("")
        .substring(0, 2)
        .toUpperCase();

    if (initials) {
        userInitials.textContent = initials;
    }
}

// CONTINUE TO LOGIN
loginButton.addEventListener("click", function () {
    window.location.href = "logIn.html";
});