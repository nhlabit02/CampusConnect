
document.addEventListener("DOMContentLoaded", function () {

    const loginForm = document.getElementById("adminLoginForm");
    const message = document.getElementById("message");
    const loginBtn = document.getElementById("loginBtn");

    loginForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        message.textContent = "";
        message.style.color = "";

        loginBtn.disabled = true;
        loginBtn.textContent = "Logging in...";

        try {

            const response = await fetch("/api/auth/admin-login", {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                credentials: "same-origin",

                body: JSON.stringify({
                    email: email,
                    password: password
                })
            });

            const result = await response.json();

            if (response.ok && result.success) {

                message.style.color = "green";
                message.textContent = "Admin login successful!";

                // Redirect to Admin Dashboard
                window.location.href = "admin-dashboard.html";

            } else {

                message.style.color = "red";
                message.textContent = result.message || "Admin login failed.";

            }

        } catch (error) {

            console.error("Admin Login Error:", error);

            message.style.color = "red";
            message.textContent = "Server connection failed. Please try again.";

        } finally {

            loginBtn.disabled = false;
            loginBtn.textContent = "Login as Admin";

        }

    });

});
