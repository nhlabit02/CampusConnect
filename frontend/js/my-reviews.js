
document.addEventListener("DOMContentLoaded", async function () {

    const myReviewsList =
        document.getElementById("myReviewsList");

    const myReviewsMessage =
        document.getElementById("myReviewsMessage");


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


    // Load Submitted Ratings and Reviews
    async function loadMyReviews() {

        try {

            myReviewsList.textContent = "Loading your reviews...";

            myReviewsMessage.textContent = "";

            const response = await fetch("/api/requests/my", {
                credentials: "same-origin"
            });

            const result = await response.json();

            if (!response.ok || !result.success) {

                throw new Error(
                    result.message || "Could not load your reviews."
                );

            }

            const requests = result.requests || [];

            // Only Requests With Submitted Reviews
            const reviewedRequests = requests.filter(function (request) {

                return Boolean(request.review_id);

            });

            myReviewsList.replaceChildren();


            // No Reviews Found
            if (reviewedRequests.length === 0) {

                const emptyState = document.createElement("div");

                emptyState.className = "empty-state";

                const heading = document.createElement("h3");

                heading.textContent = "No Ratings & Reviews Yet";

                const message = document.createElement("p");

                message.textContent =
                    "Your submitted ratings and reviews will appear here.";

                emptyState.append(heading, message);

                myReviewsList.appendChild(emptyState);

                return;

            }


            // Display Each Submitted Review
            reviewedRequests.forEach(function (request) {

                const item = document.createElement("div");

                item.className = "request-item";


                // Request Title
                const title = document.createElement("h3");

                title.textContent = request.title;


                // Category
                const category = document.createElement("p");

                category.textContent =
                    "Category: " + (request.category_name || "N/A");


                // Location
                const location = document.createElement("p");

                location.textContent =
                    "Location: " + (request.location || "N/A");


                // Request Status
                const status = document.createElement("span");

                status.className =
                    "request-status status-resolved";

                status.textContent = request.status;


                // Rating
                const ratingHeading = document.createElement("p");

                ratingHeading.textContent = "Your Rating:";


                const ratingDisplay = document.createElement("div");

                ratingDisplay.className = "review-rating-display";

                const rating = Number(request.rating);

                ratingDisplay.textContent =
                    "★".repeat(rating) +
                    "☆".repeat(5 - rating) +
                    ` (${rating}/5)`;


                // Written Review
                const reviewHeading = document.createElement("p");

                reviewHeading.textContent = "Your Review:";


                const reviewDisplay = document.createElement("p");

                reviewDisplay.className = "review-text-display";

                reviewDisplay.textContent =
                    request.review || "No written review provided.";


                // Review Submission Date
                const reviewDate = document.createElement("p");

                reviewDate.textContent = request.review_created_at
                    ? "Reviewed on: " +
                      new Date(request.review_created_at).toLocaleString()
                    : "";


                // Thank You Message
                const thankYou = document.createElement("p");

                thankYou.className = "review-submitted-message";

                thankYou.textContent =
                    "Thank you for sharing your experience!";


                item.append(
                    title,
                    category,
                    location,
                    status,
                    ratingHeading,
                    ratingDisplay,
                    reviewHeading,
                    reviewDisplay,
                    reviewDate,
                    thankYou
                );

                myReviewsList.appendChild(item);

            });

        } catch (error) {

            console.error("My Reviews Loading Error:", error);

            myReviewsList.textContent =
                "Unable to load your reviews. Please refresh the page.";

            myReviewsMessage.textContent = error.message;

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


    // Initialize Page
    const loggedIn = await checkLogin();

    if (!loggedIn) {
        return;
    }

    await loadMyReviews();

});
