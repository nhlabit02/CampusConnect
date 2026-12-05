
document.addEventListener("DOMContentLoaded", function () {
    const staffName = document.getElementById("staffName");
    const welcomeName = document.getElementById("welcomeName");
    const staffAvatar = document.getElementById("staffAvatar");

    const totalAssigned = document.getElementById("totalAssigned");
    const pendingRequests = document.getElementById("pendingRequests");
    const inProgressRequests = document.getElementById("inProgressRequests");
    const completedRequests = document.getElementById("completedRequests");

    const requestList = document.getElementById("requestList");
    const requestMessage = document.getElementById("requestMessage");
    const logoutBtn = document.getElementById("logoutBtn");

    // Check Staff Login
    async function checkStaffLogin() {
        try {
            const response = await fetch("/api/auth/staff/me", {
                credentials: "same-origin"
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                window.location.href = "staff-login.html";
                return;
            }

            const staff = result.user;

            staffName.textContent = staff.full_name;
            welcomeName.textContent = staff.full_name;

            staffAvatar.textContent = staff.full_name
                .charAt(0)
                .toUpperCase();

            loadDashboard();
        } catch (error) {
            console.error("Staff Login Check Error:", error);
            window.location.href = "staff-login.html";
        }
    }

    // Load Dashboard Data
    async function loadDashboard() {
        await Promise.all([
            loadStats(),
            loadRequests()
        ]);
    }

    // Load Statistics
    async function loadStats() {
        try {
            const response = await fetch("/api/staff/dashboard/stats", {
                credentials: "same-origin"
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "Failed to load statistics.");
            }

            const stats = result.stats;

            totalAssigned.textContent = stats.totalAssigned ?? 0;
            pendingRequests.textContent = stats.pendingRequests ?? 0;
            inProgressRequests.textContent = stats.inProgressRequests ?? 0;
            completedRequests.textContent = stats.completedRequests ?? 0;

        } catch (error) {
            console.error("Staff Stats Error:", error);
        }
    }

    // Load Assigned Requests
    async function loadRequests() {
        try {
            requestList.textContent = "Loading requests...";

            const response = await fetch("/api/staff/requests", {
                credentials: "same-origin"
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "Failed to load requests.");
            }

            requestList.replaceChildren();

            if (result.requests.length === 0) {
                requestList.textContent = "No requests have been assigned to you yet.";
                return;
            }

            result.requests.forEach(function (request) {
                const card = document.createElement("div");
                card.className = "request-card";

                const title = document.createElement("h3");
                title.textContent = request.title;

                const category = document.createElement("p");
                category.textContent = "Category: " + request.category_name;

                const student = document.createElement("p");
                student.textContent = "Student: " + request.full_name;

                const studentId = document.createElement("p");
                studentId.textContent = "Student ID: " + request.student_id;

                const location = document.createElement("p");
                location.textContent = "Location: " + request.location;

                const description = document.createElement("p");
                description.textContent = "Description: " + request.description;

                const status = document.createElement("p");
                status.textContent = "Current Status: " + request.status;

                const select = document.createElement("select");

                ["Assigned", "In Progress", "Resolved"].forEach(function (value) {
                    const option = document.createElement("option");
                    option.value = value;
                    option.textContent = value;
                    select.appendChild(option);
                });

                select.value = request.status;

                const updateBtn = document.createElement("button");
                updateBtn.type = "button";
                updateBtn.textContent = "Update Status";

                updateBtn.addEventListener("click", function () {
                    updateRequestStatus(request.id, select.value, updateBtn);
                });

                card.append(
                    title,
                    category,
                    student,
                    studentId,
                    location,
                    description,
                    status,
                    select,
                    updateBtn
                );

                requestList.appendChild(card);
            });

        } catch (error) {
            console.error("Staff Requests Error:", error);
            requestList.textContent = "Unable to load requests. Please try again.";
        }
    }

    // Update Request Status
    async function updateRequestStatus(requestId, status, button) {
        try {
            button.disabled = true;
            button.textContent = "Updating...";

            const response = await fetch(
                `/api/staff/requests/${requestId}/status`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    credentials: "same-origin",
                    body: JSON.stringify({ status })
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "Status update failed.");
            }

            requestMessage.textContent = "Request status updated successfully!";
            requestMessage.style.color = "green";

            await loadDashboard();

        } catch (error) {
            console.error("Status Update Error:", error);
            requestMessage.textContent = error.message;
            requestMessage.style.color = "red";

        } finally {
            button.disabled = false;
            button.textContent = "Update Status";
        }
    }

    // Staff Logout
    logoutBtn.addEventListener("click", async function () {
        try {
            await fetch("/api/auth/logout", {
                method: "POST",
                credentials: "same-origin"
            });

            window.location.href = "staff-login.html";

        } catch (error) {
            console.error("Staff Logout Error:", error);
            requestMessage.textContent = "Logout failed. Please try again.";
            requestMessage.style.color = "red";
        }
    });

    checkStaffLogin();
});
