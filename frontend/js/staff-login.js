
document.addEventListener("DOMContentLoaded", function () {

    const loginForm = document.getElementById("staffLoginForm");
    const message = document.getElementById("message");
    const loginBtn = document.getElementById("loginBtn");

    loginForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        message.textContent = "";
        loginBtn.disabled = true;
        loginBtn.textContent = "Logging in...";

        try {

            const response = await fetch("/api/auth/staff-login", {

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
                message.textContent = "Staff login successful!";

                window.location.href = "staff-dashboard.html";

            } else {

                message.style.color = "red";

                message.textContent =
                    result.message || "Staff login failed.";

            }

        } catch (error) {

            console.error("Staff Login Error:", error);

            message.style.color = "red";

            message.textContent =
                "Server connection failed. Please try again.";

        } finally {

            loginBtn.disabled = false;
            loginBtn.textContent = "Login as Staff";

        }

    });

});
