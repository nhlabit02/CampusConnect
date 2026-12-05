
document.addEventListener("DOMContentLoaded", async function () {

    const notificationList = document.getElementById("notificationList");
    const notificationPageMessage = document.getElementById("notificationPageMessage");
    const markAllReadBtn = document.getElementById("markAllReadBtn");

    const topUserName = document.getElementById("topUserName");
    const userAvatar = document.getElementById("userAvatar");
    const logoutBtn = document.getElementById("logoutBtn");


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
    // 2. LOAD ALL NOTIFICATIONS
    // =====================================

    async function loadNotifications() {

        try {

            notificationList.innerHTML = `
                <div class="notification-empty">
                    Loading notifications...
                </div>
            `;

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

            notificationList.replaceChildren();

            notificationPageMessage.textContent =
                `Unread Notifications: ${result.unreadCount || 0}`;


            // No Notifications
            if (notifications.length === 0) {

                const emptyMessage = document.createElement("div");

                emptyMessage.className = "notification-empty";

                emptyMessage.textContent = "No notifications yet.";

                notificationList.appendChild(emptyMessage);

                return;

            }


            // Display Notifications
            notifications.forEach(function (notification) {

                const item = document.createElement("div");

                item.className = "notification-page-item";

                if (!notification.is_read) {
                    item.classList.add("unread");
                }


                const title = document.createElement("h3");

                title.textContent = notification.title;


                const message = document.createElement("p");

                message.textContent = notification.message;


                const date = document.createElement("small");

                date.textContent = notification.created_at
                    ? new Date(notification.created_at).toLocaleString()
                    : "";


                item.appendChild(title);
                item.appendChild(message);
                item.appendChild(date);


                // Show Read Status
                const status = document.createElement("p");

                status.style.marginTop = "8px";
                status.style.fontSize = "12px";

                status.textContent = notification.is_read
                    ? "✓ Read"
                    : "● Unread";

                item.appendChild(status);


                // Mark Single Notification as Read
                if (!notification.is_read) {

                    const readButton = document.createElement("button");

                    readButton.type = "button";
                    readButton.textContent = "Mark as Read";

                    readButton.addEventListener("click", async function () {

                        await markNotificationRead(notification.id);

                    });

                    item.appendChild(readButton);

                }


                notificationList.appendChild(item);

            });

        } catch (error) {

            console.error("Notification Loading Error:", error);

            notificationList.textContent =
                "Could not load notifications. Please try again.";

        }

    }


    // =====================================
    // 3. MARK SINGLE NOTIFICATION AS READ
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

            alert("Could not mark notification as read.");

        }

    }


    // =====================================
    // 4. MARK ALL NOTIFICATIONS AS READ
    // =====================================

    markAllReadBtn.addEventListener("click", async function () {

        try {

            markAllReadBtn.disabled = true;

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

            alert("Could not mark all notifications as read.");

        } finally {

            markAllReadBtn.disabled = false;

        }

    });


    // =====================================
    // 5. LOGOUT
    // =====================================

    logoutBtn.addEventListener("click", async function () {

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
    // 6. INITIALIZE NOTIFICATIONS PAGE
    // =====================================

    const loggedIn = await checkLogin();

    if (!loggedIn) {
        return;
    }

    await loadNotifications();

});
