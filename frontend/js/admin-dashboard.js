
document.addEventListener("DOMContentLoaded", async function () {

    // ==============================
    // 1. DOM ELEMENTS
    // ==============================

    const adminName = document.getElementById("adminName");
    const welcomeName = document.getElementById("welcomeName");
    const adminAvatar = document.getElementById("adminAvatar");

    const totalRequests = document.getElementById("totalRequests");
    const pendingRequests = document.getElementById("pendingRequests");
    const assignedRequests = document.getElementById("assignedRequests");
    const inProgressRequests = document.getElementById("inProgressRequests");
    const completedRequests = document.getElementById("completedRequests");
    const totalStudents = document.getElementById("totalStudents");

    const requestList = document.getElementById("requestList");
    const studentList = document.getElementById("studentList");
    const technicianList = document.getElementById("technicianList");

    const requestSearch = document.getElementById("requestSearch");
    const statusFilter = document.getElementById("statusFilter");

    // Get selected request status from URL
const urlParams = new URLSearchParams(window.location.search);
const selectedStatus = urlParams.get("status");

if (selectedStatus && statusFilter) {
    statusFilter.value = selectedStatus;
}

    const logoutBtn = document.getElementById("logoutBtn");

    const API = "/api/admin";

    const statuses = [
        "Pending",
        "Assigned",
        "In Progress",
        "Resolved"
    ];


    // ==============================
    // 2. HELPER FUNCTION
    // ==============================

    function createElement(tag, className, value) {

        const element = document.createElement(tag);

        if (className) {
            element.className = className;
        }

        element.textContent = value ?? "";

        return element;
    }


    // ==============================
    // 3. ADMIN LOGIN CHECK
    // ==============================

    async function checkAdminLogin() {

        try {

            const response = await fetch("/api/auth/admin/me", {
                credentials: "same-origin"
            });

            if (!response.ok) {
                window.location.href = "admin-login.html";
                return false;
            }

            const result = await response.json();
            const admin = result.user;

            if (!admin || admin.role !== "Admin") {
                window.location.href = "admin-login.html";
                return false;
            }

            const name = admin.full_name || "Admin";

            if (adminName) adminName.textContent = name;

            if (welcomeName) welcomeName.textContent = name;

            if (adminAvatar) {
                adminAvatar.textContent = name.charAt(0).toUpperCase();
            }

            return true;

        } catch (error) {

            console.error("Admin Authentication Error:", error);

            window.location.href = "admin-login.html";

            return false;
        }
    }


    // ==============================
    // 4. LOAD DASHBOARD STATISTICS
    // ==============================

    async function loadStats() {

        try {

            const response = await fetch(`${API}/dashboard/stats`);
            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Could not load statistics."
                );
            }

            const stats = result.stats;

            if (totalRequests) {
                totalRequests.textContent = stats.totalRequests ?? 0;
            }

            if (pendingRequests) {
                pendingRequests.textContent = stats.pendingRequests ?? 0;
            }

            if (assignedRequests) {
                assignedRequests.textContent = stats.assignedRequests ?? 0;
            }

            if (inProgressRequests) {
                inProgressRequests.textContent = stats.inProgressRequests ?? 0;
            }

            if (completedRequests) {
                completedRequests.textContent = stats.resolvedRequests ?? 0;
            }

            if (totalStudents) {
                totalStudents.textContent = stats.totalStudents ?? 0;
            }

        } catch (error) {

            console.error("Statistics Error:", error);
        }
    }


    // ==============================
    // 5. MATCH REQUEST WITH WORKING FIELD
    // ==============================

    function getRequiredField(request) {

        const category = [
            request.category_name,
            request.title,
            request.description
        ].filter(Boolean).join(" ").toLowerCase();

        if (
            category.includes("wifi") ||
            category.includes("internet") ||
            category.includes("network")
        ) {
            return "Internet & Networking";
        }

        if (
            category.includes("computer") ||
            category.includes("pc") ||
            category.includes("printer")
        ) {
            return "Computer & IT";
        }

        if (
            category.includes("projector") ||
            category.includes("multimedia")
        ) {
            return "Projector & Multimedia";
        }

        if (
            category.includes("air conditioner") ||
            category.includes("ac not working") ||
            category.includes("cooling")
        ) {
            return "AC & Cooling";
        }

        if (
            category.includes("plumbing") ||
            category.includes("water") ||
            category.includes("tap")
        ) {
            return "Plumbing";
        }

        if (
            category.includes("chair") ||
            category.includes("desk") ||
            category.includes("furniture")
        ) {
            return "Furniture & Maintenance";
        }

        if (
            category.includes("light") ||
            category.includes("fan") ||
            category.includes("electrical")
        ) {
            return "Electrical";
        }

        return null;
    }


    // ==============================
    // 6. LOAD ALL SERVICE REQUESTS
    // ==============================

    async function loadRequests() {

        requestList.replaceChildren();

        try {

            // Load requests and technicians together

            const [requestResponse, technicianResponse] =
                await Promise.all([
                    fetch(`${API}/requests`),
                    fetch(`${API}/technicians`)
                ]);

            const result = await requestResponse.json();
            const technicianResult = await technicianResponse.json();

            if (!requestResponse.ok || !result.success) {
                throw new Error(
                    result.message || "Could not load requests."
                );
            }

            if (!technicianResponse.ok || !technicianResult.success) {
                throw new Error("Could not load technicians.");
            }

            const technicians = technicianResult.technicians;

            if (result.requests.length === 0) {

                requestList.appendChild(
                    createElement(
                        "p",
                        "empty-message",
                        "No service requests found."
                    )
                );

                return;
            }


            // Create each request card

            result.requests.forEach(request => {

                const card = createElement("div", "request-item");

                // Search information

                card.dataset.search = [
                    request.title,
                    request.full_name,
                    request.student_id,
                    request.email
                ].join(" ").toLowerCase();

                card.dataset.status = request.status;


                // Request heading

                const heading = createElement(
                    "h3",
                    "request-title",
                    request.title
                );


                // Status badge

                const statusBadge = createElement(
                    "span",
                    `status-badge status-${request.status
                        .toLowerCase()
                        .replace(/\s+/g, "-")}`,
                    request.status
                );


                const cardHeader = createElement(
                    "div",
                    "request-card-header"
                );

                cardHeader.appendChild(heading);
                cardHeader.appendChild(statusBadge);


                // Student information

                const student = createElement(
                    "p",
                    "request-info",
                    `Student: ${request.full_name} (${request.student_id})`
                );

                const email = createElement(
                    "p",
                    "request-info",
                    `Email: ${request.email}`
                );

                const category = createElement(
                    "p",
                    "request-info",
                    `Category: ${request.category_name}`
                );

                const location = createElement(
                    "p",
                    "request-info",
                    `Location: ${request.location}`
                );

                const description = createElement(
                    "p",
                    "request-description",
                    request.description
                );

                const date = createElement(
                    "p",
                    "request-info",
                    `Submitted: ${
                        request.created_at
                            ? new Date(request.created_at).toLocaleString()
                            : "N/A"
                    }`
                );


                // Add basic information to card

                card.appendChild(cardHeader);
                card.appendChild(student);
                card.appendChild(email);
                card.appendChild(category);
                card.appendChild(location);
                card.appendChild(description);
                card.appendChild(date);


                // ==============================
                // TECHNICIAN ASSIGNMENT SECTION
                // ==============================

                const assignmentSection = createElement(
                    "div",
                    "status-control"
                );

                const requiredField = getRequiredField(request);


                // If already assigned

                if (request.assigned_to) {

                    assignmentSection.appendChild(
                        createElement(
                            "p",
                            "request-info",
                            `Assigned Technician: ${request.technician_name || "Unknown"}`
                        )
                    );

                    assignmentSection.appendChild(
                        createElement(
                            "p",
                            "request-info",
                            `Technician ID: ${request.technician_code || "N/A"}`
                        )
                    );

                    assignmentSection.appendChild(
                        createElement(
                            "p",
                            "request-info",
                            `Working Field: ${request.working_field || "N/A"}`
                        )
                    );

                } else if (request.status !== "Resolved") {

                    const assignLabel = createElement(
                        "label",
                        "",
                        "Assign Technician: "
                    );

                    const technicianSelect = document.createElement("select");

                    technicianSelect.className = "status-select";


                    // Default option

                    const defaultOption = document.createElement("option");

                    defaultOption.value = "";
                    defaultOption.textContent = "Select Technician";

                    technicianSelect.appendChild(defaultOption);


                    // Find matching available technicians

                    const matchingTechnicians = technicians.filter(
                        technician => {

                            return (
                                technician.availability === "Available" &&
                                requiredField &&
                                technician.working_field === requiredField
                            );
                        }
                    );


                    // Add matching technicians to dropdown

                    matchingTechnicians.forEach(technician => {

                        const option = document.createElement("option");

                        option.value = technician.id;

                        option.textContent =
                            `${technician.full_name} (${technician.technician_code}) - ${technician.working_field}`;

                        technicianSelect.appendChild(option);
                    });


                    assignLabel.appendChild(technicianSelect);

                    assignmentSection.appendChild(assignLabel);


                    // If no matching technician

                    if (matchingTechnicians.length === 0) {

                        assignmentSection.appendChild(
                            createElement(
                                "p",
                                "empty-message",
                                requiredField
                                    ? `No available technician for ${requiredField}.`
                                    : "No matching working field found for this request."
                            )
                        );

                    } else {

                        // Assign button

                        const assignButton = createElement(
                            "button",
                            "status-update-btn",
                            "Assign Technician"
                        );

                        assignButton.type = "button";


                        assignButton.addEventListener(
                            "click",
                            async function () {

                                const technicianId = technicianSelect.value;

                                if (!technicianId) {

                                    alert("Please select a technician first.");

                                    return;
                                }

                                assignButton.disabled = true;

                                assignButton.textContent = "Assigning...";


                                try {

                                    const assignResponse = await fetch(
                                        `${API}/requests/${request.id}/assign`,
                                        {
                                            method: "PATCH",

                                            headers: {
                                                "Content-Type": "application/json"
                                            },

                                            body: JSON.stringify({
                                                technicianId: Number(technicianId)
                                            })
                                        }
                                    );

                                    const assignResult =
                                        await assignResponse.json();


                                    if (
                                        !assignResponse.ok ||
                                        !assignResult.success
                                    ) {
                                        throw new Error(
                                            assignResult.message ||
                                            "Technician assignment failed."
                                        );
                                    }


                                    alert(
                                        "Technician assigned successfully!"
                                    );


                                    // Refresh dashboard information

                                    await Promise.all([
                                        loadRequests(),
                                        loadStats(),
                                        loadTechnicians()
                                    ]);

                                } catch (error) {

                                    alert(error.message);

                                    assignButton.disabled = false;

                                    assignButton.textContent =
                                        "Assign Technician";
                                }
                            }
                        );


                        assignmentSection.appendChild(assignButton);
                    }
                }


                card.appendChild(assignmentSection);

                // ==============================
// ASSIGNMENT HISTORY SECTION
// ==============================

const historySection = createElement(
    "div",
    "status-control"
);

const historyButton = createElement(
    "button",
    "status-update-btn",
    "View Assignment History"
);

historyButton.type = "button";

const historyContainer = createElement(
    "div",
    "assignment-history"
);

historyContainer.style.display = "none";

historyButton.addEventListener("click", async function () {

    if (historyContainer.style.display === "none") {

        historyContainer.style.display = "block";
        historyButton.textContent = "Hide Assignment History";

        historyContainer.replaceChildren();

        const loadingMessage = createElement(
            "p",
            "",
            "Loading assignment history..."
        );

        historyContainer.appendChild(loadingMessage);

        try {

            const response = await fetch(
                `${API}/requests/${request.id}/history`
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Could not load history."
                );
            }

            historyContainer.replaceChildren();

            if (result.history.length === 0) {

                historyContainer.appendChild(
                    createElement(
                        "p",
                        "empty-message",
                        "No assignment history found."
                    )
                );

            } else {

                result.history.forEach(item => {

                    const historyItem = createElement(
                        "div",
                        "history-item"
                    );

                    historyItem.appendChild(
                        createElement(
                            "p",
                            "",
                            `Technician: ${item.technician_name}`
                        )
                    );

                    historyItem.appendChild(
                        createElement(
                            "p",
                            "",
                            `Technician ID: ${item.technician_code}`
                        )
                    );

                    historyItem.appendChild(
                        createElement(
                            "p",
                            "",
                            `Working Field: ${item.working_field}`
                        )
                    );

                    historyItem.appendChild(
                        createElement(
                            "p",
                            "",
                            `Assigned By: ${item.assigned_by_name}`
                        )
                    );

                    historyItem.appendChild(
                        createElement(
                            "p",
                            "",
                            `Assigned At: ${
                                new Date(item.assigned_at).toLocaleString()
                            }`
                        )
                    );

                    historyContainer.appendChild(historyItem);

                });

            }

        } catch (error) {

            historyContainer.replaceChildren();

            historyContainer.appendChild(
                createElement(
                    "p",
                    "error-message",
                    error.message
                )
            );

        }

    } else {

        historyContainer.style.display = "none";
        historyButton.textContent = "View Assignment History";

    }

});

historySection.appendChild(historyButton);
historySection.appendChild(historyContainer);

card.appendChild(historySection);


                // ==============================
                // REQUEST STATUS UPDATE SECTION
                // ==============================

                const statusRow = createElement(
                    "div",
                    "status-control"
                );

                const statusLabel = createElement(
                    "label",
                    "",
                    "Request Status: "
                );


                const statusSelect = document.createElement("select");

                statusSelect.className = "status-select";


                statuses.forEach(status => {

                    const option = document.createElement("option");

                    option.value = status;
                    option.textContent = status;

                    statusSelect.appendChild(option);
                });


                statusSelect.value = request.status;


                const updateButton = createElement(
                    "button",
                    "status-update-btn",
                    "Update Status"
                );

                updateButton.type = "button";


                updateButton.addEventListener(
                    "click",
                    async function () {

                        updateButton.disabled = true;

                        updateButton.textContent = "Updating...";


                        try {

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


                            const updateResult =
                                await updateResponse.json();


                            if (
                                !updateResponse.ok ||
                                !updateResult.success
                            ) {
                                throw new Error(
                                    updateResult.message ||
                                    "Status update failed."
                                );
                            }


                            alert(
                                "Request status updated successfully!"
                            );


                            await Promise.all([
                                loadRequests(),
                                loadStats(),
                                loadTechnicians()
                            ]);

                        } catch (error) {

                            alert(error.message);

                            updateButton.disabled = false;

                            updateButton.textContent = "Update Status";
                        }
                    }
                );


                statusLabel.appendChild(statusSelect);

                statusRow.appendChild(statusLabel);
                statusRow.appendChild(updateButton);

                card.appendChild(statusRow);


                // Add complete card

                requestList.appendChild(card);

            });


            // Apply existing search and filter

            filterRequests();

        } catch (error) {

            console.error("Requests Error:", error);

            requestList.appendChild(
                createElement("p", "error-message", error.message)
            );
        }
    }


    // ==============================
    // 7. LOAD REGISTERED STUDENTS
    // ==============================

    async function loadStudents() {

        if (!studentList) return;

        studentList.replaceChildren();

        try {

            const response = await fetch(`${API}/students`);

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Could not load students."
                );
            }

            if (result.students.length === 0) {

                studentList.appendChild(
                    createElement(
                        "p",
                        "empty-message",
                        "No students found."
                    )
                );

                return;
            }


            const table = createElement("table", "data-table");

            const thead = document.createElement("thead");

            const headerRow = document.createElement("tr");


            ["Name", "Student ID", "Email"].forEach(title => {

                headerRow.appendChild(
                    createElement("th", "", title)
                );
            });


            thead.appendChild(headerRow);

            const tbody = document.createElement("tbody");


            result.students.forEach(student => {

                const row = document.createElement("tr");

                row.appendChild(
                    createElement("td", "", student.full_name)
                );

                row.appendChild(
                    createElement("td", "", student.student_id)
                );

                row.appendChild(
                    createElement("td", "", student.email)
                );

                tbody.appendChild(row);
            });


            table.appendChild(thead);

            table.appendChild(tbody);

            studentList.appendChild(table);


        } catch (error) {

            console.error("Students Error:", error);

            studentList.appendChild(
                createElement("p", "error-message", error.message)
            );
        }
    }


    // ==============================
    // 8. LOAD ALL TECHNICIANS
    // ==============================

    async function loadTechnicians() {

        if (!technicianList) return;

        technicianList.replaceChildren();

        try {

            const response = await fetch(`${API}/technicians`);

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Could not load technicians."
                );
            }

            if (result.technicians.length === 0) {

                technicianList.appendChild(
                    createElement(
                        "p",
                        "empty-message",
                        "No technicians found."
                    )
                );

                return;
            }


            const table = createElement("table", "data-table");

            const thead = document.createElement("thead");

            const headerRow = document.createElement("tr");


            [
                "Technician ID",
                "Name",
                "Email",
                "Working Field",
                "Availability"
            ].forEach(title => {

                headerRow.appendChild(
                    createElement("th", "", title)
                );
            });


            thead.appendChild(headerRow);

            const tbody = document.createElement("tbody");


            result.technicians.forEach(technician => {

                const row = document.createElement("tr");

                row.appendChild(
                    createElement(
                        "td",
                        "",
                        technician.technician_code
                    )
                );

                row.appendChild(
                    createElement(
                        "td",
                        "",
                        technician.full_name
                    )
                );

                row.appendChild(
                    createElement(
                        "td",
                        "",
                        technician.email
                    )
                );

                row.appendChild(
                    createElement(
                        "td",
                        "",
                        technician.working_field
                    )
                );

                row.appendChild(
                    createElement(
                        "td",
                        "",
                        technician.availability
                    )
                );

                tbody.appendChild(row);
            });


            table.appendChild(thead);

            table.appendChild(tbody);

            technicianList.appendChild(table);


        } catch (error) {

            console.error("Technicians Error:", error);

            technicianList.appendChild(
                createElement("p", "error-message", error.message)
            );
        }
    }


    // ==============================
    // 9. SEARCH AND FILTER REQUESTS
    // ==============================

    function filterRequests() {

        const searchText = requestSearch.value.trim().toLowerCase();

        const selectedStatus = statusFilter.value;

        const cards = requestList.querySelectorAll(".request-item");


        cards.forEach(card => {

            const matchesSearch =
                card.dataset.search.includes(searchText);

            const matchesStatus =
                selectedStatus === "All" ||
                card.dataset.status === selectedStatus;


            card.style.display =
                matchesSearch && matchesStatus ? "" : "none";
        });
    }


    if (requestSearch) {
    requestSearch.addEventListener("input", filterRequests);
}

if (statusFilter) {
    statusFilter.addEventListener("change", filterRequests);
}


    // ==============================
    // 10. ADMIN LOGOUT
    // ==============================

    if (logoutBtn) {

        logoutBtn.addEventListener(
            "click",
            async function () {

                try {

                    await fetch("/api/auth/logout", {
                        method: "POST",
                        credentials: "same-origin"
                    });

                    window.location.href = "admin-login.html";

                } catch (error) {

                    console.error("Logout Error:", error);

                    alert("Could not logout. Please try again.");
                }
            }
        );
    }


    // ==============================
    // 11. INITIALIZE DASHBOARD
    // ==============================

    const isAdmin = await checkAdminLogin();

if (isAdmin) {

    const tasks = [];

    if (totalRequests || pendingRequests || assignedRequests ||
        inProgressRequests || completedRequests || totalStudents) {
        tasks.push(loadStats());
    }

    if (requestList) {
        tasks.push(loadRequests());
    }

    if (studentList) {
        tasks.push(loadStudents());
    }

    if (technicianList) {
        tasks.push(loadTechnicians());
    }

    await Promise.all(tasks);
}

});
