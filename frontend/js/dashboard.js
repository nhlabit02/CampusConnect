
document.addEventListener("DOMContentLoaded", async function () {

    const requestForm = document.getElementById("requestForm");
    const formContainer = document.getElementById("requestFormContainer");
    const requestList = document.getElementById("requestList");
    const formMessage = document.getElementById("formMessage");

    let currentUser = null;

    // =====================================
    // 1. CHECK LOGIN AND LOAD DASHBOARD
    // =====================================

    async function checkLogin() {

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

            currentUser = result.user;

            // Display student information

            document.getElementById("welcomeName").textContent =
                currentUser.full_name;

            document.getElementById("topUserName").textContent =
                currentUser.full_name;

            document.getElementById("userAvatar").textContent =
                currentUser.full_name.charAt(0).toUpperCase();

            document.getElementById("profileName").textContent =
                currentUser.full_name;

            document.getElementById("profileStudentId").textContent =
                currentUser.student_id || "N/A";

            document.getElementById("profileEmail").textContent =
                currentUser.email;

            document.getElementById("profileRole").textContent =
                currentUser.role;

            return true;

        } catch (error) {

            console.error("Login Check Error:", error);

            window.location.href = "login.html";

            return false;
        }
    }


    // =====================================
    // 2. LOAD REQUEST CATEGORIES
    // =====================================

    async function loadCategories() {

        const categorySelect = document.getElementById("category");

        try {

            const response = await fetch(
                "/api/requests/categories",
                {
                    credentials: "same-origin"
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Could not load categories."
                );
            }

            categorySelect.innerHTML =
                '<option value="">Select a category</option>';

            result.categories.forEach(function (category) {

                const option = document.createElement("option");

                option.value = category.id;

                option.textContent = category.category_name;

                categorySelect.appendChild(option);

            });

        } catch (error) {

            console.error("Category Error:", error);

            categorySelect.innerHTML =
                '<option value="">Failed to load categories</option>';

        }
    }


    // =====================================
    // 3. LOAD STUDENT REQUESTS
    // =====================================

    async function loadMyRequests() {

        try {

            const response = await fetch(
                "/api/requests/my",
                {
                    credentials: "same-origin"
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {

                throw new Error(
                    result.message || "Could not load requests."
                );

            }

            const requests = result.requests || [];

            requestList.innerHTML = "";

            if (requests.length === 0) {

                requestList.innerHTML = `
                    <div class="empty-state">
                        <div class="empty-icon">+</div>
                        <h3>No Requests Yet</h3>
                        <p>
                            You have not submitted any service requests.
                        </p>
                    </div>
                `;

                return;
            }

            requests.forEach(function (request) {

                const item = document.createElement("div");

                item.className = "request-item";

                // Request Title

                const title = document.createElement("h3");

                title.textContent = request.title;

                // Category

                const category = document.createElement("p");

                category.textContent =
                    "Category: " +
                    (request.category_name || "N/A");

                // Location

                const location = document.createElement("p");

                location.textContent =
                    "Location: " + request.location;

                // Description

                const description = document.createElement("p");

                description.textContent =
                    "Description: " + request.description;

                // Status Badge

                const status = document.createElement("span");

                const statusValue = request.status || "Pending";

                const statusClass = statusValue
                    .toLowerCase()
                    .replace(/\s+/g, "-");

                status.className =
                    `request-status status-${statusClass}`;

                status.textContent = statusValue;

                // Submission Date

                const date = document.createElement("p");

                date.textContent = request.created_at
                    ? "Submitted: " +
                      new Date(request.created_at).toLocaleString()
                    : "";

                // Append Elements

                item.appendChild(title);
                item.appendChild(category);
                item.appendChild(location);
                item.appendChild(description);
                item.appendChild(status);
                item.appendChild(date);

                requestList.appendChild(item);

            });

        } catch (error) {

            console.error("Request Loading Error:", error);

            document.getElementById("requestListMessage").textContent =
                "Unable to load your requests. Please refresh the page.";

        }
    }


    // =====================================
    // 4. LOAD REQUEST STATISTICS
    // =====================================

    async function loadStats() {

        try {

            const response = await fetch(
                "/api/requests/stats",
                {
                    credentials: "same-origin"
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error("Could not load statistics.");
            }

            const stats = result.stats || result;

            document.getElementById("totalRequests").textContent =
                stats.total_requests ?? 0;

            document.getElementById("pendingRequests").textContent =
                stats.pending_requests ?? 0;

            document.getElementById("completedRequests").textContent =
                stats.completed_requests ?? 0;

        } catch (error) {

            console.error("Statistics Error:", error);

        }
    }


    // =====================================
    // 5. OPEN REQUEST FORM
    // =====================================

    document.getElementById("newRequestBtn")
        .addEventListener("click", function () {

            formContainer.classList.add("show");

            formContainer.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

        });


    // =====================================
    // 6. CLOSE REQUEST FORM
    // =====================================

    document.getElementById("cancelRequestBtn")
        .addEventListener("click", function () {

            requestForm.reset();

            formMessage.textContent = "";

            formContainer.classList.remove("show");

        });


    // =====================================
    // 7. SUBMIT SERVICE REQUEST
    // =====================================

    requestForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const submitButton =
            document.getElementById("submitRequestBtn");

        const categoryId =
            document.getElementById("category").value;

        const title =
            document.getElementById("requestTitle").value.trim();

        const location =
            document.getElementById("requestLocation").value.trim();

        const description =
            document.getElementById("requestDescription").value.trim();


        if (!categoryId || !title || !location || !description) {

            formMessage.style.color = "red";

            formMessage.textContent =
                "Please fill in all fields.";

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


            // Refresh dashboard information

            await loadMyRequests();

            await loadStats();


            setTimeout(function () {

                formContainer.classList.remove("show");

                formMessage.textContent = "";

            }, 1500);


        } catch (error) {

            console.error("Submission Error:", error);

            formMessage.style.color = "red";

            formMessage.textContent = error.message;


        } finally {

            submitButton.disabled = false;

            submitButton.textContent = "Submit Request";

        }

    });


    // =====================================
    // 8. LOGOUT
    // =====================================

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


    // =====================================
    // 9. INITIALIZE DASHBOARD
    // =====================================

    const loggedIn = await checkLogin();

    if (!loggedIn) {
        return;
    }

    await Promise.all([
        loadCategories(),
        loadMyRequests(),
        loadStats()
    ]);

});
