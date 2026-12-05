
document.addEventListener("DOMContentLoaded", async function () {

    const requestForm = document.getElementById("requestForm");
    const formMessage = document.getElementById("formMessage");
    const submitButton = document.getElementById("submitRequestBtn");

    // Check Student Login
    async function checkLogin() {

        try {
            const response = await fetch("/api/auth/me", {
                credentials: "same-origin"
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                window.location.href = "login.html";
                return false;
            }

            const user = result.user;

            document.getElementById("topUserName").textContent =
                user.full_name;

            document.getElementById("userAvatar").textContent =
                user.full_name.charAt(0).toUpperCase();

            return true;

        } catch (error) {
            console.error("Login Check Error:", error);
            window.location.href = "login.html";
            return false;
        }
    }

    // Load Request Categories
    async function loadCategories() {

        const categorySelect = document.getElementById("category");

        try {
            const response = await fetch("/api/requests/categories", {
                credentials: "same-origin"
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Could not load categories."
                );
            }

            categorySelect.replaceChildren();

            const defaultOption = document.createElement("option");
            defaultOption.value = "";
            defaultOption.textContent = "Select a category";
            categorySelect.appendChild(defaultOption);

            result.categories.forEach(function (category) {

                const option = document.createElement("option");
                option.value = category.id;
                option.textContent = category.category_name;

                categorySelect.appendChild(option);

            });

        } catch (error) {
            console.error("Category Error:", error);

            categorySelect.replaceChildren();

            const option = document.createElement("option");
            option.value = "";
            option.textContent = "Failed to load categories";

            categorySelect.appendChild(option);
        }
    }

    // Submit New Request
    requestForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const categoryId = document.getElementById("category").value;
        const title = document.getElementById("requestTitle").value.trim();
        const location = document.getElementById("requestLocation").value.trim();
        const description = document.getElementById("requestDescription").value.trim();

        if (!categoryId || !title || !location || !description) {
            formMessage.style.color = "red";
            formMessage.textContent = "Please fill in all fields.";
            return;
        }

        const requestData = {
            category_id: Number(categoryId),
            title: title,
            location: location,
            description: description
        };

        try {
            submitButton.disabled = true;
            submitButton.textContent = "Submitting...";
            formMessage.textContent = "";

            const response = await fetch("/api/requests", {
                method: "POST",
                credentials: "same-origin",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(requestData)
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Request submission failed."
                );
            }

            formMessage.style.color = "green";
            formMessage.textContent =
                "Service request submitted successfully!";

            requestForm.reset();

        } catch (error) {
            console.error("Submission Error:", error);

            formMessage.style.color = "red";
            formMessage.textContent = error.message;

        } finally {
            submitButton.disabled = false;
            submitButton.textContent = "Submit Request";
        }
    });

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

    // Initialize Page
    const loggedIn = await checkLogin();

    if (!loggedIn) {
        return;
    }

    await loadCategories();

});
