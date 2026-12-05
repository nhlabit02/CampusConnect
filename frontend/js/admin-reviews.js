
document.addEventListener("DOMContentLoaded", async function () {

    // ==============================
    // 1. DOM ELEMENTS
    // ==============================

    const adminName = document.getElementById("adminName");
    const adminAvatar = document.getElementById("adminAvatar");

    const totalReviews = document.getElementById("totalReviews");
    const averageRating = document.getElementById("averageRating");

    const adminReviewsList = document.getElementById("adminReviewsList");
    const adminReviewsMessage = document.getElementById("adminReviewsMessage");

    const logoutBtn = document.getElementById("logoutBtn");

    const API = "/api/admin";

    let ratingFilter = null;
    let allReviews = [];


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

            if (adminName) {
                adminName.textContent = name;
            }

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
    // 4. DISPLAY STAR RATING
    // ==============================

    function getStars(rating) {

        const stars = document.createElement("div");

        stars.className = "review-rating-display";

        for (let i = 1; i <= 5; i++) {

            const star = createElement(
                "span",
                i <= Number(rating) ? "rating-star selected" : "rating-star",
                "★"
            );

            stars.appendChild(star);
        }

        return stars;
    }


    // ==============================
    // 5. CREATE RATING FILTER
    // ==============================

    function createRatingFilter() {

        if (ratingFilter) return;

        const filterContainer = document.createElement("div");

        filterContainer.className = "rating-filter-container";

        const filterLabel = createElement(
            "label",
            "",
            "Filter by Rating:"
        );

        filterLabel.htmlFor = "ratingFilter";

        ratingFilter = document.createElement("select");

        ratingFilter.id = "ratingFilter";
        ratingFilter.className = "rating-filter";

        const options = [
            { value: "all", text: "All Ratings" },
            { value: "5", text: "5 Star Reviews" },
            { value: "4", text: "4 Star Reviews" },
            { value: "3", text: "3 Star Reviews" },
            { value: "2", text: "2 Star Reviews" },
            { value: "1", text: "1 Star Reviews" }
        ];

        options.forEach(item => {

            const option = document.createElement("option");

            option.value = item.value;
            option.textContent = item.text;

            ratingFilter.appendChild(option);
        });

        filterContainer.appendChild(filterLabel);
        filterContainer.appendChild(ratingFilter);

        adminReviewsList.parentElement.insertBefore(
            filterContainer,
            adminReviewsList
        );

        ratingFilter.addEventListener("change", applyRatingFilter);
    }


    // ==============================
    // 6. APPLY RATING FILTER
    // ==============================

    function applyRatingFilter() {

        if (!ratingFilter || !adminReviewsList) return;

        const selectedRating = ratingFilter.value;

        const reviewCards = adminReviewsList.querySelectorAll(
            ".request-item"
        );

        let visibleCount = 0;

        reviewCards.forEach(card => {

            const matchesRating =
                selectedRating === "all" ||
                card.dataset.rating === selectedRating;

            if (matchesRating) {

                card.style.display = "";

                visibleCount++;

            } else {

                card.style.display = "none";
            }

        });


        // Update message

        if (adminReviewsMessage) {

            if (visibleCount === 0) {

                adminReviewsMessage.textContent =
                    "No reviews found for this rating.";

            } else if (selectedRating === "all") {

                adminReviewsMessage.textContent =
                    `Showing all ${visibleCount} student review(s).`;

            } else {

                adminReviewsMessage.textContent =
                    `Showing ${visibleCount} review(s) with ${selectedRating} star rating.`;
            }
        }
    }


    // ==============================
    // 7. LOAD ALL STUDENT REVIEWS
    // ==============================

    async function loadReviews() {

        if (!adminReviewsList) return;

        adminReviewsList.replaceChildren();

        if (adminReviewsMessage) {
            adminReviewsMessage.textContent = "Loading reviews...";
        }

        try {

            const response = await fetch(`${API}/reviews`, {
                credentials: "same-origin"
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Could not load reviews."
                );
            }

            allReviews = result.reviews || [];


            // Create Rating Filter

            createRatingFilter();


            // Update total reviews

            if (totalReviews) {
                totalReviews.textContent = allReviews.length;
            }


            // Calculate average rating

            const totalRating = allReviews.reduce(
                (sum, review) => sum + Number(review.rating),
                0
            );

            const average = allReviews.length > 0
                ? (totalRating / allReviews.length).toFixed(1)
                : "0.0";

            if (averageRating) {
                averageRating.textContent = `${average} / 5`;
            }


            // No reviews found

            if (allReviews.length === 0) {

                if (adminReviewsMessage) {
                    adminReviewsMessage.textContent =
                        "No student reviews have been submitted yet.";
                }

                return;
            }


            // Create review cards

            allReviews.forEach(review => {

                const card = createElement(
                    "div",
                    "request-item"
                );

                // Store rating for filtering

                card.dataset.rating = String(review.rating);


                // Request information

                card.appendChild(
                    createElement(
                        "h3",
                        "request-title",
                        review.request_title || "Untitled Request"
                    )
                );

                card.appendChild(
                    createElement(
                        "p",
                        "request-info",
                        `Request ID: ${review.request_id}`
                    )
                );

                card.appendChild(
                    createElement(
                        "p",
                        "request-info",
                        `Category: ${review.category_name || "N/A"}`
                    )
                );

                card.appendChild(
                    createElement(
                        "p",
                        "request-info",
                        `Location: ${review.location || "N/A"}`
                    )
                );


                // Student information

                const studentSection = createElement(
                    "div",
                    "status-control"
                );

                studentSection.appendChild(
                    createElement(
                        "h4",
                        "",
                        "Student Information"
                    )
                );

                studentSection.appendChild(
                    createElement(
                        "p",
                        "request-info",
                        `Name: ${review.student_name || "N/A"}`
                    )
                );

                studentSection.appendChild(
                    createElement(
                        "p",
                        "request-info",
                        `Student ID: ${review.student_code || "N/A"}`
                    )
                );

                studentSection.appendChild(
                    createElement(
                        "p",
                        "request-info",
                        `Email: ${review.student_email || "N/A"}`
                    )
                );

                card.appendChild(studentSection);


                // Rating section

                const ratingSection = createElement(
                    "div",
                    "status-control"
                );

                ratingSection.appendChild(
                    createElement(
                        "h4",
                        "",
                        "Student Rating"
                    )
                );

                ratingSection.appendChild(
                    getStars(review.rating)
                );

                ratingSection.appendChild(
                    createElement(
                        "p",
                        "request-info",
                        `${review.rating} out of 5 stars`
                    )
                );

                card.appendChild(ratingSection);


                // Written review

                const reviewSection = createElement(
                    "div",
                    "status-control"
                );

                reviewSection.appendChild(
                    createElement(
                        "h4",
                        "",
                        "Written Review"
                    )
                );

                reviewSection.appendChild(
                    createElement(
                        "p",
                        "request-description",
                        review.review || "No written comment provided."
                    )
                );

                card.appendChild(reviewSection);


                // Review date

                const reviewDate = review.reviewed_at
                    ? new Date(review.reviewed_at).toLocaleString()
                    : "N/A";

                card.appendChild(
                    createElement(
                        "p",
                        "request-info",
                        `Reviewed At: ${reviewDate}`
                    )
                );


                // Add card to page

                adminReviewsList.appendChild(card);

            });


            // Apply selected filter

            applyRatingFilter();


        } catch (error) {

            console.error("Admin Reviews Error:", error);

            if (adminReviewsMessage) {
                adminReviewsMessage.textContent = error.message;
            }

            adminReviewsList.appendChild(
                createElement(
                    "p",
                    "error-message",
                    error.message
                )
            );
        }
    }


    // ==============================
    // 8. ADMIN LOGOUT
    // ==============================

    if (logoutBtn) {

        logoutBtn.addEventListener("click", async function () {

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

        });
    }


    // ==============================
    // 9. INITIALIZE ADMIN REVIEWS
    // ==============================

    const isAdmin = await checkAdminLogin();

    if (isAdmin) {
        await loadReviews();
    }

});
