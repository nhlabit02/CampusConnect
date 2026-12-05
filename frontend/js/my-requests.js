
document.addEventListener("DOMContentLoaded", async function () {

    const requestList = document.getElementById("requestList");
    const requestListMessage = document.getElementById("requestListMessage");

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


    // Create Rating and Review Section
    function createReviewSection(request) {

        const reviewSection = document.createElement("div");
        reviewSection.className = "request-review-section";

        const heading = document.createElement("h4");
        heading.textContent = "Rate Your Experience";

        reviewSection.appendChild(heading);

        // If Review Already Exists
        if (request.review_id) {

            const ratingDisplay = document.createElement("p");
            ratingDisplay.className = "review-rating-display";
            ratingDisplay.textContent =
                "Your Rating: " +
                "★".repeat(Number(request.rating)) +
                "☆".repeat(5 - Number(request.rating));

            const reviewDisplay = document.createElement("p");
            reviewDisplay.className = "review-text-display";
            reviewDisplay.textContent =
                request.review || "No written review provided.";

            const submittedMessage = document.createElement("p");
            submittedMessage.className = "review-submitted-message";
            submittedMessage.textContent = "Thank you! Your review has been submitted.";

            reviewSection.append(
                ratingDisplay,
                reviewDisplay,
                submittedMessage
            );

            return reviewSection;
        }

        // Star Rating
        const starContainer = document.createElement("div");
        starContainer.className = "review-star-container";

        let selectedRating = 0;

        const starButtons = [];

        const ratingMessage = document.createElement("p");
        ratingMessage.className = "rating-message";
        ratingMessage.textContent = "Select your rating (1–5 stars).";

        for (let i = 1; i <= 5; i++) {

            const starButton = document.createElement("button");

            starButton.type = "button";
            starButton.className = "rating-star";
            starButton.textContent = "★";
            starButton.setAttribute("aria-label", `${i} star rating`);

            starButton.addEventListener("click", function () {

                selectedRating = i;

                starButtons.forEach(function (button, index) {

                    button.classList.toggle(
                        "selected",
                        index < selectedRating
                    );

                });

                ratingMessage.textContent =
                    `You selected ${selectedRating} out of 5 stars.`;

            });

            starButtons.push(starButton);
            starContainer.appendChild(starButton);
        }

        // Review Text
        const reviewLabel = document.createElement("label");
        reviewLabel.textContent = "Write Your Review";

        const reviewTextarea = document.createElement("textarea");
        reviewTextarea.className = "review-textarea";
        reviewTextarea.placeholder =
            "Share your experience about this service...";
        reviewTextarea.maxLength = 2000;
        reviewTextarea.rows = 4;

        // Submit Button
        const submitButton = document.createElement("button");
        submitButton.type = "button";
        submitButton.className = "submit-review-btn";
        submitButton.textContent = "Submit Review";

        const feedbackMessage = document.createElement("p");
        feedbackMessage.className = "review-feedback-message";

        submitButton.addEventListener("click", async function () {

            if (selectedRating === 0) {
                feedbackMessage.textContent =
                    "Please select a star rating first.";
                return;
            }

            submitButton.disabled = true;
            feedbackMessage.textContent = "Submitting your review...";

            try {

                const response = await fetch(
                    `/api/requests/${request.id}/review`,
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        credentials: "same-origin",
                        body: JSON.stringify({
                            rating: selectedRating,
                            review: reviewTextarea.value.trim()
                        })
                    }
                );

                const result = await response.json();

                if (!response.ok || !result.success) {
                    throw new Error(
                        result.message || "Could not submit review."
                    );
                }

                feedbackMessage.textContent =
                    "Your review was submitted successfully!";

                // Reload requests to display saved review
                await loadMyRequests();

            } catch (error) {

                console.error("Review Submission Error:", error);

                feedbackMessage.textContent = error.message;
                submitButton.disabled = false;

            }

        });

        reviewSection.append(
            starContainer,
            ratingMessage,
            reviewLabel,
            reviewTextarea,
            submitButton,
            feedbackMessage
        );

        return reviewSection;
    }


    // Load Student Requests
    async function loadMyRequests() {

        try {

            requestList.textContent = "Loading requests...";

            const response = await fetch("/api/requests/my", {
                credentials: "same-origin"
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Could not load requests."
                );
            }

            const requests = result.requests || [];

            requestList.replaceChildren();

            if (requests.length === 0) {

                const emptyState = document.createElement("div");
                emptyState.className = "empty-state";

                const heading = document.createElement("h3");
                heading.textContent = "No Requests Yet";

                const message = document.createElement("p");
                message.textContent =
                    "You have not submitted any service requests.";

                emptyState.append(heading, message);
                requestList.appendChild(emptyState);

                return;
            }

            requests.forEach(function (request) {

                const item = document.createElement("div");
                item.className = "request-item";

                const title = document.createElement("h3");
                title.textContent = request.title;

                const category = document.createElement("p");
                category.textContent =
                    "Category: " + (request.category_name || "N/A");

                const location = document.createElement("p");
                location.textContent =
                    "Location: " + request.location;

                const description = document.createElement("p");
                description.textContent =
                    "Description: " + request.description;

                const status = document.createElement("span");

                const statusValue = request.status || "Pending";

                const statusClass = statusValue
                    .toLowerCase()
                    .replace(/\s+/g, "-");

                status.className =
                    `request-status status-${statusClass}`;

                status.textContent = statusValue;

                const date = document.createElement("p");

                date.textContent = request.created_at
                    ? "Submitted: " +
                      new Date(request.created_at).toLocaleString()
                    : "";

                item.append(
                    title,
                    category,
                    location,
                    description,
                    status,
                    date
                );

                // Show Review Section Only for Resolved Requests
                if (statusValue === "Resolved") {
                    item.appendChild(createReviewSection(request));
                }

                requestList.appendChild(item);

            });

        } catch (error) {

            console.error("Request Loading Error:", error);

            requestList.textContent =
                "Unable to load your requests. Please refresh the page.";

            if (requestListMessage) {
                requestListMessage.textContent = error.message;
            }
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

    await loadMyRequests();

});
