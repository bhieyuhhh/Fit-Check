
"use strict";

document.addEventListener("DOMContentLoaded", function () {

    // GET VERIFIED USER INFORMATION
    const fullName = sessionStorage.getItem("fitcheckFullName");
    const email = sessionStorage.getItem("fitcheckEmail");

    // HTML ELEMENTS
    const userInitials = document.getElementById("userInitials");
    const userName = document.getElementById("userName");
    const userEmail = document.getElementById("userEmail");
    const loginButton = document.getElementById("loginButton");

    // DISPLAY USER INFORMATION
    if (fullName && email) {

        userName.textContent = fullName;
        userEmail.textContent = email;

        // GENERATE INITIALS FROM FULL NAME
        const initials = fullName
            .trim()
            .split(/\s+/)
            .filter(Boolean)
            .map(word => word.charAt(0))
            .join("")
            .substring(0, 2)
            .toUpperCase();

        userInitials.textContent = initials || "FC";

    } else {

        userName.textContent = "Fit Check User";
        userEmail.textContent = "Verified email unavailable";
        userInitials.textContent = "FC";

        console.warn("Verified user information is missing.");
    }

    // CONTINUE TO LOGIN
    loginButton.addEventListener("click", function () {

        sessionStorage.removeItem("fitcheckFullName");
        sessionStorage.removeItem("fitcheckEmail");

        window.location.href = "logIn.html";
    });

});