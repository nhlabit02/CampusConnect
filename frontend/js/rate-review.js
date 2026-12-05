
document.addEventListener("DOMContentLoaded", async function () {

    const reviewRequestList =
        document.getElementById("reviewRequestList");

    const reviewRequestMessage =
        document.getElementById("reviewRequestMessage");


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


    // Create Rating Form
    function createReviewForm(request) {

        const reviewSection = document.createElement("div");
        reviewSection.className = "request-review-section";

        const heading = document.createElement("h4");
        heading.textContent = "Rate Your Experience";

        const description = document.createElement("p");
        description.textContent =
            "How was your experience with this service?";

        // Star Rating
        const starContainer = document.createElement("div");
        starContainer.className = "review-star-container";

        let selectedRating = 0;

        const starButtons = [];

        const ratingMessage = document.createElement("p");
        ratingMessage.className = "rating-message";
        ratingMessage.textContent =
            "Select your rating (1–5 stars).";

        for (let i = 1; i <= 5; i++) {

            const starButton = document.createElement("button");

            starButton.type = "button";
            starButton.className = "rating-star";
            starButton.textContent = "★";

            starButton.setAttribute(
                "aria-label",
                `${i} star rating`
            );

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


        // Submit Review
        submitButton.addEventListener("click", async function () {

            if (selectedRating === 0) {

                feedbackMessage.textContent =
                    "Please select a star rating first.";

                return;
            }

            submitButton.disabled = true;

            feedbackMessage.textContent =
                "Submitting your review...";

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

                // Reload list after successful submission
                await loadReviewRequests();

            } catch (error) {

                console.error("Review Submission Error:", error);

                feedbackMessage.textContent = error.message;

                submitButton.disabled = false;

            }

        });


        reviewSection.append(
            heading,
            description,
            starContainer,
            ratingMessage,
            reviewLabel,
            reviewTextarea,
            submitButton,
            feedbackMessage
        );

        return reviewSection;

    }


    // Load Resolved Requests Without Reviews
    async function loadReviewRequests() {

        try {

            reviewRequestList.textContent =
                "Loading requests...";

            reviewRequestMessage.textContent = "";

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

            // Only Resolved and Not Yet Reviewed Requests
            const pendingReviews = requests.filter(function (request) {

                return (
                    request.status === "Resolved" &&
                    !request.review_id
                );

            });

            reviewRequestList.replaceChildren();


            // No Requests Waiting for Review
            if (pendingReviews.length === 0) {

                const emptyState = document.createElement("div");

                emptyState.className = "empty-state";

                const heading = document.createElement("h3");

                heading.textContent = "No Requests Waiting for Review";

                const message = document.createElement("p");

                message.textContent =
                    "All your resolved requests have been reviewed, or you don't have any resolved requests yet.";

                emptyState.append(heading, message);

                reviewRequestList.appendChild(emptyState);

                return;

            }


            // Display Eligible Requests
            pendingReviews.forEach(function (request) {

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

                status.className =
                    "request-status status-resolved";

                status.textContent = request.status;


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


                // Add Rating Form
                item.appendChild(createReviewForm(request));

                reviewRequestList.appendChild(item);

            });

        } catch (error) {

            console.error("Request Loading Error:", error);

            reviewRequestList.textContent =
                "Unable to load requests. Please refresh the page.";

            reviewRequestMessage.textContent = error.message;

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

    await loadReviewRequests();

});
