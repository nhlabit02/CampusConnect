
document.addEventListener("DOMContentLoaded", async function () {

    // HTML Elements
    const totalRequests = document.getElementById("totalRequests");
    const pendingRequests = document.getElementById("pendingRequests");
    const completedRequests = document.getElementById("completedRequests");
    const ratedRequests = document.getElementById("ratedRequests");

    const statusChartElement = document.getElementById("statusChart");
    const ratingChartElement = document.getElementById("ratingChart");
    const analyticsMessage = document.getElementById("analyticsMessage");

    let statusChart = null;
    let ratingChart = null;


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


    // Load Student Analytics
    async function loadAnalytics() {

        try {

            analyticsMessage.textContent = "Loading analytics...";

            const response = await fetch("/api/requests/my", {
                credentials: "same-origin"
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Could not load analytics."
                );
            }

            const requests = result.requests || [];

            // Calculate Statistics
            const total = requests.length;

            const pending = requests.filter(function (request) {
                return (request.status || "").toLowerCase() === "pending";
            }).length;

            const completed = requests.filter(function (request) {
                return (request.status || "").toLowerCase() === "resolved";
            }).length;

            const rated = requests.filter(function (request) {
                return Boolean(request.review_id);
            }).length;

            // Display Statistics
            totalRequests.textContent = total;
            pendingRequests.textContent = pending;
            completedRequests.textContent = completed;
            ratedRequests.textContent = rated;

            // Create Charts
            createStatusChart(requests);
            createRatingChart(completed, rated);

            analyticsMessage.textContent =
                "Your request analytics have been updated successfully.";

        } catch (error) {

            console.error("Analytics Loading Error:", error);

            analyticsMessage.textContent =
                "Unable to load analytics. " + error.message;

        }
    }


    // Request Status Pie Chart
    function createStatusChart(requests) {

        if (statusChart) {
            statusChart.destroy();
        }

        if (requests.length === 0) {

            statusChartElement.textContent =
                "No requests available to display.";

            return;
        }

        const statusCounts = {};

        requests.forEach(function (request) {

            const status = request.status || "Unknown";

            statusCounts[status] = (statusCounts[status] || 0) + 1;

        });

        const labels = Object.keys(statusCounts);
        const values = Object.values(statusCounts);

        statusChartElement.innerHTML = "";

        const canvas = document.createElement("canvas");
        canvas.id = "requestStatusCanvas";

        statusChartElement.appendChild(canvas);

        statusChart = new Chart(canvas, {

            type: "pie",

            data: {
                labels: labels,

                datasets: [{
                    data: values,

                    backgroundColor: [
                        "#F59E0B",
                        "#3B82F6",
                        "#8B5CF6",
                        "#22C55E",
                        "#EF4444"
                    ],

                    borderWidth: 2,
                    borderColor: "#ffffff"
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        position: "bottom"
                    }
                }
            }

        });
    }


    // Rating Progress Pie Chart
    function createRatingChart(completed, rated) {

        if (ratingChart) {
            ratingChart.destroy();
        }

        if (completed === 0) {

            ratingChartElement.textContent =
                "No completed requests available for rating.";

            return;
        }

        const notRated = Math.max(completed - rated, 0);

        ratingChartElement.innerHTML = "";

        const canvas = document.createElement("canvas");
        canvas.id = "ratingProgressCanvas";

        ratingChartElement.appendChild(canvas);

        ratingChart = new Chart(canvas, {

            type: "pie",

            data: {

                labels: [
                    "Rated Requests",
                    "Not Yet Rated"
                ],

                datasets: [{

                    data: [rated, notRated],

                    backgroundColor: [
                        "#9333EA",
                        "#CBD5E1"
                    ],

                    borderWidth: 2,
                    borderColor: "#ffffff"

                }]

            },

            options: {

                responsive: true,
                maintainAspectRatio: false,

                plugins: {

                    legend: {
                        position: "bottom"
                    }

                }

            }

        });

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


    // Initialize Page
    const loggedIn = await checkLogin();

    if (!loggedIn) {
        return;
    }

    await loadAnalytics();

});
