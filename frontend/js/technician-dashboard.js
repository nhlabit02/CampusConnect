
const API = "/api/staff";

const technicianName = document.getElementById("technicianName");
const technicianCode = document.getElementById("technicianCode");
const workingField = document.getElementById("workingField");
const availability = document.getElementById("availability");

const totalAssigned = document.getElementById("totalAssigned");
const inProgress = document.getElementById("inProgress");
const resolved = document.getElementById("resolved");

const requestList = document.getElementById("requestList");
const logoutBtn = document.getElementById("logoutBtn");


// =====================================
// CHECK STAFF LOGIN
// =====================================

async function checkStaffLogin() {

    try {

        const response = await fetch("/api/auth/staff/me");
        const result = await response.json();

        if (!response.ok || !result.success) {
            window.location.href = "staff-login.html";
            return false;
        }

        technicianName.textContent = result.user.full_name;

        return true;

    } catch (error) {

        console.error("Login Check Error:", error);
        window.location.href = "staff-login.html";

        return false;
    }
}


// =====================================
// LOAD TECHNICIAN PROFILE
// =====================================

async function loadProfile() {

    try {

        const response = await fetch(`${API}/profile`);
        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message);
        }

        const technician = result.technician;

        technicianName.textContent = technician.full_name;
        technicianCode.textContent = technician.technician_code;
        workingField.textContent = technician.working_field;
        availability.textContent = technician.availability;

    } catch (error) {

        console.error("Profile Error:", error);
        technicianName.textContent = "Unable to load";
        technicianCode.textContent = "Unavailable";
        workingField.textContent = "Unavailable";
        availability.textContent = "Unavailable";

    }
}


// =====================================
// LOAD DASHBOARD STATISTICS
// =====================================

async function loadStats() {

    try {

        const response = await fetch(`${API}/dashboard/stats`);
        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message);
        }

        const stats = result.stats;

        totalAssigned.textContent = stats.totalAssigned || 0;
        inProgress.textContent = stats.inProgressRequests || 0;
        resolved.textContent = stats.completedRequests || 0;

    } catch (error) {

        console.error("Statistics Error:", error);

    }
}


// =====================================
// LOAD ASSIGNED REQUESTS
// =====================================

async function loadRequests() {

    try {

        const response = await fetch(`${API}/requests`);
        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message);
        }

        requestList.replaceChildren();

        if (result.requests.length === 0) {

            requestList.textContent = "No requests assigned yet.";
            return;

        }

        result.requests.forEach(request => {

            const card = document.createElement("div");
            card.className = "technician-request-card";

            const heading = document.createElement("h3");
            heading.textContent = request.title;

            const requestId = document.createElement("p");
            requestId.textContent = `Request ID: ${request.id}`;

            const student = document.createElement("p");
            student.textContent = `Student: ${request.full_name}`;

            const studentId = document.createElement("p");
            studentId.textContent = `Student ID: ${request.student_id}`;

            const email = document.createElement("p");
            email.textContent = `Email: ${request.email}`;

            const category = document.createElement("p");
            category.textContent = `Category: ${request.category_name}`;

            const location = document.createElement("p");
            location.textContent = `Location: ${request.location}`;

            const description = document.createElement("p");
            description.textContent = `Description: ${request.description}`;

            const status = document.createElement("p");
            status.textContent = `Current Status: ${request.status}`;

            card.append(
                heading,
                requestId,
                student,
                studentId,
                email,
                category,
                location,
                description,
                status
            );


            // STATUS UPDATE SECTION

            if (request.status !== "Resolved") {

                const statusSelect = document.createElement("select");

                const allowedStatuses = [
                    "Assigned",
                    "In Progress",
                    "Resolved"
                ];

                allowedStatuses.forEach(value => {

                    const option = document.createElement("option");

                    option.value = value;
                    option.textContent = value;

                    if (value === request.status) {
                        option.selected = true;
                    }

                    statusSelect.appendChild(option);

                });

                const updateButton = document.createElement("button");

                updateButton.textContent = "Update Status";

                updateButton.addEventListener("click", async () => {

                    try {

                        updateButton.disabled = true;

                        const updateResponse = await fetch(
                            `${API}/requests/${request.id}/status`,
                            {
                                method: "PATCH",
                                headers: {
                                    "Content-Type": "application/json"
                                },
                                body: JSON.stringify({
                                    status: statusSelect.value
                                })
                            }
                        );

                        const updateResult = await updateResponse.json();

                        if (!updateResponse.ok || !updateResult.success) {
                            throw new Error(updateResult.message);
                        }

                        alert("Request status updated successfully!");

                        await loadRequests();
                        await loadStats();
                        await loadProfile();

                    } catch (error) {

                        alert(error.message || "Could not update status.");

                    } finally {

                        updateButton.disabled = false;

                    }

                });

                card.append(statusSelect, updateButton);

            }

            requestList.appendChild(card);

        });

    } catch (error) {

        console.error("Requests Error:", error);

        requestList.textContent =
            error.message || "Could not load assigned requests.";

    }
}


// =====================================
// LOGOUT
// =====================================

logoutBtn.addEventListener("click", async () => {

    try {

        const response = await fetch("/api/auth/logout", {
            method: "POST"
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message);
        }

        window.location.href = "staff-login.html";

    } catch (error) {

        alert(error.message || "Logout failed.");

    }

});


// =====================================
// INITIALIZE DASHBOARD
// =====================================

async function initializeDashboard() {

    const loggedIn = await checkStaffLogin();

    if (!loggedIn) {
        return;
    }

    await Promise.all([
        loadProfile(),
        loadStats(),
        loadRequests()
    ]);

}

initializeDashboard();
