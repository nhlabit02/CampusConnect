
const form = document.getElementById("loginForm");
const message = document.getElementById("message");

form.addEventListener("submit", async function(event) {

    event.preventDefault();

    // Get Selected Role
    const selectedRole = document.querySelector(
        'input[name="role"]:checked'
    );

    const role = selectedRole ? selectedRole.value : "";

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    if (!role || !email || !password) {
        message.style.color = "red";
        message.textContent =
            "Please select your role and enter email and password.";
        return;
    }

    const button = form.querySelector(".login-btn");

    button.disabled = true;
    button.textContent = "Logging in...";

    message.style.color = "#4f46e5";
    message.textContent = "Please wait...";

    // Select API and Dashboard
    let loginAPI = "";
    let dashboardURL = "";

    if (role === "Student") {
        loginAPI = "/api/auth/login";
        dashboardURL = "dashboard.html";

    } else if (role === "Admin") {
        loginAPI = "/api/auth/admin-login";
        dashboardURL = "admin-dashboard.html";

    } else if (role === "Staff") {
        loginAPI = "/api/auth/staff-login";
        dashboardURL = "staff-dashboard.html";
    }

    try {

        const response = await fetch(loginAPI, {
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

            message.textContent =
                "Welcome, " + result.user.full_name + "!";

            // Redirect to Selected Role Dashboard
            window.location.href = dashboardURL;

        } else {

            message.style.color = "red";

            message.textContent =
                result.message || "Login failed.";

        }

    } catch (error) {

        console.error("Login Error:", error);

        message.style.color = "red";
        message.textContent = "Server connection failed.";

    } finally {

        button.disabled = false;
        button.textContent = "Login to CampusConnect";

    }

});
