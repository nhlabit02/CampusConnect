
const form = document.getElementById("registerForm");
const message = document.getElementById("message");

form.addEventListener("submit", async function(event) {

    event.preventDefault();

    // Get form values
    const fullName = document.getElementById("fullName").value.trim();
    const studentId = document.getElementById("studentId").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    // Client-side validation
    if (
        !fullName ||
        !studentId ||
        !email ||
        !password ||
        !confirmPassword
    ) {
        message.style.color = "red";
        message.textContent = "Please fill in all fields.";
        return;
    }

    if (password.length < 8) {
        message.style.color = "red";
        message.textContent = "Password must be at least 8 characters.";
        return;
    }

    if (password !== confirmPassword) {
        message.style.color = "red";
        message.textContent = "Passwords do not match.";
        return;
    }

    // Disable button while submitting
    const button = form.querySelector(".register-btn");

    button.disabled = true;
    button.textContent = "Creating Account...";

    message.style.color = "#2563eb";
    message.textContent = "Please wait...";

    try {

        // Send data to Backend API
        const response = await fetch("/api/auth/register", {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                full_name: fullName,
                student_id: studentId,
                email: email,
                password: password,
                confirm_password: confirmPassword
            })
        });

        const result = await response.json();

        if (response.ok && result.success) {

            message.style.color = "green";
            message.textContent = result.message;

            form.reset();

        } else {

            message.style.color = "red";
            message.textContent = result.message || "Registration failed.";

        }

    } catch (error) {

        console.error("Registration Error:", error);

        message.style.color = "red";
        message.textContent = "Server connection failed. Please try again.";

    } finally {

        button.disabled = false;
        button.textContent = "Create Account";

    }

});
