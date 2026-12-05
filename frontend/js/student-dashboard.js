
document.addEventListener("DOMContentLoaded", async function () {

    const welcomeName = document.getElementById("welcomeName");
    const topUserName = document.getElementById("topUserName");
    const userAvatar = document.getElementById("userAvatar");

    // Notification Elements
    const notificationBtn = document.getElementById("notificationBtn");
    const notificationBtnSidebar = document.getElementById("notificationBtnSidebar");

    const notificationPanel = document.getElementById("notificationPanel");

    const notificationCount = document.getElementById("notificationCount");
    const notificationCountSidebar = document.getElementById("notificationCountSidebar");

    const notificationList = document.getElementById("notificationList");
    const markAllReadBtn = document.getElementById("markAllReadBtn");


    // =====================================
    // 1. CHECK STUDENT LOGIN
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

            const user = result.user;

            welcomeName.textContent = user.full_name;
            topUserName.textContent = user.full_name;

            userAvatar.textContent =
                user.full_name.charAt(0).toUpperCase();

            return true;

        } catch (error) {

            console.error("Login Check Error:", error);
            window.location.href = "login.html";

            return false;

        }

    }


    // =====================================
    // 2. LOAD STUDENT STATISTICS
    // =====================================

    async function loadStats() {

        try {

            const response = await fetch("/api/requests/stats", {
                credentials: "same-origin"
            });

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
    // 3. UPDATE BOTH NOTIFICATION COUNTS
    // =====================================

    function updateNotificationCount(count) {

        const unreadCount = Number(count || 0);

        // Top Right Count
        if (notificationCount) {

            notificationCount.textContent = unreadCount;

            notificationCount.style.display =
                unreadCount > 0 ? "flex" : "none";

        }

        // Sidebar Count
        if (notificationCountSidebar) {

            notificationCountSidebar.textContent = unreadCount;

            notificationCountSidebar.style.display =
                unreadCount > 0 ? "flex" : "none";

        }

    }


    // =====================================
    // 4. LOAD NOTIFICATIONS
    // =====================================

    async function loadNotifications() {

        try {

            const response = await fetch("/api/notifications", {
                method: "GET",
                credentials: "same-origin"
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Could not load notifications."
                );
            }

            const notifications = result.notifications || [];

            // Update Both Notification Counts
            updateNotificationCount(result.unreadCount);


            // Clear Previous Notifications
            notificationList.replaceChildren();


            // Show Empty Message
            if (notifications.length === 0) {

                const emptyMessage = document.createElement("p");

                emptyMessage.className = "no-notifications";
                emptyMessage.textContent = "No notifications yet.";

                notificationList.appendChild(emptyMessage);

                return;

            }


            // Display Notifications
            notifications.forEach(function (notification) {

                const item = document.createElement("div");

                item.className = "notification-item";

                if (!notification.is_read) {
                    item.classList.add("unread");
                }


                const title = document.createElement("h4");

                title.className = "notification-item-title";
                title.textContent = notification.title;


                const message = document.createElement("p");

                message.className = "notification-item-message";
                message.textContent = notification.message;


                const date = document.createElement("small");

                date.className = "notification-item-date";

                date.textContent = notification.created_at
                    ? new Date(notification.created_at).toLocaleString()
                    : "";


                item.appendChild(title);
                item.appendChild(message);
                item.appendChild(date);


                // Click Notification to Mark as Read
                item.addEventListener("click", async function () {

                    if (!notification.is_read) {

                        await markNotificationRead(notification.id);

                    }

                    // Open My Requests Page
                    window.location.href = "my-requests.html";

                });


                notificationList.appendChild(item);

            });

        } catch (error) {

            console.error("Notification Loading Error:", error);

            notificationList.textContent =
                "Could not load notifications. Please try again.";

        }

    }


    // =====================================
    // 5. MARK SINGLE NOTIFICATION AS READ
    // =====================================

    async function markNotificationRead(notificationId) {

        try {

            const response = await fetch(
                `/api/notifications/${notificationId}/read`,
                {
                    method: "PATCH",
                    credentials: "same-origin"
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Could not mark notification as read."
                );
            }

            await loadNotifications();

        } catch (error) {

            console.error("Mark Notification Read Error:", error);

        }

    }


    // =====================================
    // 6. MARK ALL NOTIFICATIONS AS READ
    // =====================================

    if (markAllReadBtn) {

        markAllReadBtn.addEventListener("click", async function (event) {

            event.stopPropagation();

            try {

                const response = await fetch(
                    "/api/notifications/read-all",
                    {
                        method: "PATCH",
                        credentials: "same-origin"
                    }
                );

                const result = await response.json();

                if (!response.ok || !result.success) {
                    throw new Error(
                        result.message || "Could not update notifications."
                    );
                }

                await loadNotifications();

            } catch (error) {

                console.error("Mark All Read Error:", error);

                alert("Could not mark notifications as read.");

            }

        });

    }


    // =====================================
    // 7. OPEN AND CLOSE NOTIFICATION PANEL
    // =====================================

    function toggleNotificationPanel(event) {

        event.stopPropagation();

        if (!notificationPanel) {
            return;
        }

        notificationPanel.classList.toggle("hidden");

        if (!notificationPanel.classList.contains("hidden")) {
            loadNotifications();
        }

    }


    // Top Right Notification Button
    if (notificationBtn) {

        notificationBtn.addEventListener(
            "click",
            toggleNotificationPanel
        );

    }


    // Sidebar Notification Button
    if (notificationBtnSidebar) {

        notificationBtnSidebar.addEventListener(
            "click",
            toggleNotificationPanel
        );

    }


    // Close Panel When Clicking Outside
    document.addEventListener("click", function (event) {

        if (!notificationPanel) {
            return;
        }

        if (
            !notificationPanel.contains(event.target) &&
            !notificationBtn?.contains(event.target) &&
            !notificationBtnSidebar?.contains(event.target)
        ) {

            notificationPanel.classList.add("hidden");

        }

    });


    // =====================================
    // 8. LOGOUT
    // =====================================

    document.getElementById("logoutBtn").addEventListener(
        "click",
        async function () {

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

        }
    );


    // =====================================
    // 9. INITIALIZE DASHBOARD
    // =====================================

    const loggedIn = await checkLogin();

    if (!loggedIn) {
        return;
    }

    await loadStats();

    await loadNotifications();

});
