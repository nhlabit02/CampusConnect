
document.addEventListener("DOMContentLoaded", async function () {

    // Check Student Login and Load Profile
    async function loadProfile() {

        try {
            const response = await fetch("/api/auth/me", {
                method: "GET",
                credentials: "same-origin"
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                window.location.href = "login.html";
                return false;
            }

            const user = result.user;

            // Display User Information
            document.getElementById("topUserName").textContent =
                user.full_name;

            document.getElementById("userAvatar").textContent =
                user.full_name.charAt(0).toUpperCase();

            document.getElementById("profileName").textContent =
                user.full_name;

            document.getElementById("profileStudentId").textContent =
                user.student_id || "N/A";

            document.getElementById("profileEmail").textContent =
                user.email;

            document.getElementById("profileRole").textContent =
                user.role;

            return true;

        } catch (error) {
            console.error("Profile Loading Error:", error);
            window.location.href = "login.html";
            return false;
        }
    }

    // Logout
    document.getElementById("logoutBtn")
        .addEventListener("click", async function () {

            try {
                const response = await fetch("/api/auth/logout", {
                    method: "POST",
                    credentials: "same-origin"
                });

                const result = await response.json();

                if (response.ok && result.success) {
                    window.location.href = "login.html";
                } else {
                    alert("Logout failed. Please try again.");
                }

            } catch (error) {
                console.error("Logout Error:", error);
                alert("Server connection failed.");
            }
        });

    // Initialize Profile
    await loadProfile();

});
