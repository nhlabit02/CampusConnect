
const express = require("express");
const db = require("../db");

const router = express.Router();

// Check Student Login
function requireStudent(req, res, next) {

    if (!req.session.user) {
        return res.status(401).json({
            success: false,
            message: "Please login first."
        });
    }

    if (req.session.user.role !== "Student") {
        return res.status(403).json({
            success: false,
            message: "Only students can perform this action."
        });
    }

    next();
}


// GET ALL REQUEST CATEGORIES
router.get("/categories", requireStudent, async (req, res) => {

    try {

        const [categories] = await db.query(
            `SELECT id, category_name, description
             FROM request_categories
             ORDER BY category_name ASC`
        );

        return res.json({
            success: true,
            categories: categories
        });

    } catch (error) {

        console.error("Category Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Could not load request categories."
        });

    }

});


// SUBMIT NEW SERVICE REQUEST
router.post("/", requireStudent, async (req, res) => {

    try {

        const {
            category_id,
            title,
            description,
            location
        } = req.body;

        // Validate required fields
        if (!category_id || !title || !description || !location) {

            return res.status(400).json({
                success: false,
                message: "Please fill in all fields."
            });

        }

        const cleanTitle = title.trim();
        const cleanDescription = description.trim();
        const cleanLocation = location.trim();

        if (
            !cleanTitle ||
            !cleanDescription ||
            !cleanLocation
        ) {

            return res.status(400).json({
                success: false,
                message: "Fields cannot be empty."
            });

        }

        if (
            cleanTitle.length > 200 ||
            cleanLocation.length > 200
        ) {

            return res.status(400).json({
                success: false,
                message: "Title or location is too long."
            });

        }

        if (cleanDescription.length > 10000) {

            return res.status(400).json({
                success: false,
                message: "Description is too long."
            });

        }

        // Check category
        const [categories] = await db.query(
            "SELECT id FROM request_categories WHERE id = ?",
            [category_id]
        );

        if (categories.length === 0) {

            return res.status(400).json({
                success: false,
                message: "Invalid service category."
            });

        }

        // Get logged-in student database ID
        const studentDatabaseId = req.session.user.id;

        // Insert request into database
        const [result] = await db.query(
            `INSERT INTO service_requests
            (student_id, category_id, title, description, location)
            VALUES (?, ?, ?, ?, ?)`,
            [
                studentDatabaseId,
                category_id,
                cleanTitle,
                cleanDescription,
                cleanLocation
            ]
        );

        // Create Notification for Student
        try {

            await db.query(
                `INSERT INTO notifications
                (student_id, request_id, title, message)
                VALUES (?, ?, ?, ?)`,
                [
                    studentDatabaseId,
                    result.insertId,
                    "Request Submitted",
                    `Your service request "${cleanTitle}" has been submitted successfully.`
                ]
            );

        } catch (notificationError) {

            console.error(
                "Notification Creation Error:",
                notificationError.message
            );

        }

        return res.status(201).json({
            success: true,
            message: "Service request submitted successfully!",
            request_id: result.insertId
        });

    } catch (error) {

        console.error("Request Submission Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Could not submit service request."
        });

    }

});


// GET STUDENT'S OWN REQUESTS WITH REVIEW INFORMATION
router.get("/my", requireStudent, async (req, res) => {

    try {

        const studentDatabaseId = req.session.user.id;

        const [requests] = await db.query(
            `SELECT
                sr.id,
                sr.title,
                sr.description,
                sr.location,
                sr.status,
                sr.created_at,
                sr.updated_at,
                rc.category_name,
                rr.id AS review_id,
                rr.rating,
                rr.review,
                rr.created_at AS review_created_at

             FROM service_requests sr

             JOIN request_categories rc
                ON sr.category_id = rc.id

             LEFT JOIN request_reviews rr
                ON sr.id = rr.request_id
                AND rr.student_id = sr.student_id

             WHERE sr.student_id = ?

             ORDER BY sr.created_at DESC`,
            [studentDatabaseId]
        );

        return res.json({
            success: true,
            requests: requests
        });

    } catch (error) {

        console.error("My Requests Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Could not load your requests."
        });

    }

});


// GET STUDENT REQUEST STATISTICS
router.get("/stats", requireStudent, async (req, res) => {

    try {

        const studentDatabaseId = req.session.user.id;

        const [rows] = await db.query(
            `SELECT
                COUNT(*) AS total_requests,

                SUM(CASE
                    WHEN status = 'Pending'
                    THEN 1 ELSE 0
                END) AS pending_requests,

                SUM(CASE
                    WHEN status = 'Resolved'
                    THEN 1 ELSE 0
                END) AS completed_requests

             FROM service_requests
             WHERE student_id = ?`,
            [studentDatabaseId]
        );

        return res.json({
            success: true,
            stats: {
                total_requests: Number(rows[0].total_requests || 0),
                pending_requests: Number(rows[0].pending_requests || 0),
                completed_requests: Number(rows[0].completed_requests || 0)
            }
        });

    } catch (error) {

        console.error("Request Stats Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Could not load request statistics."
        });

    }

});


// SUBMIT RATING AND REVIEW
router.post("/:id/review", requireStudent, async (req, res) => {

    try {

        const requestId = Number(req.params.id);
        const studentId = req.session.user.id;

        const { rating, review } = req.body;

        // Validate Request ID
        if (!Number.isInteger(requestId) || requestId <= 0) {

            return res.status(400).json({
                success: false,
                message: "Invalid request ID."
            });

        }

        // Validate Rating
        if (
            !Number.isInteger(Number(rating)) ||
            Number(rating) < 1 ||
            Number(rating) > 5
        ) {

            return res.status(400).json({
                success: false,
                message: "Rating must be between 1 and 5 stars."
            });

        }

        // Validate Review
        const cleanReview = typeof review === "string"
            ? review.trim()
            : "";

        if (cleanReview.length > 2000) {

            return res.status(400).json({
                success: false,
                message: "Review cannot exceed 2000 characters."
            });

        }

        // Check Request Ownership and Status
        const [requests] = await db.query(
            `SELECT id, status
             FROM service_requests
             WHERE id = ? AND student_id = ?`,
            [requestId, studentId]
        );

        if (requests.length === 0) {

            return res.status(404).json({
                success: false,
                message: "Service request not found."
            });

        }

        if (requests[0].status !== "Resolved") {

            return res.status(400).json({
                success: false,
                message: "You can review only completed requests."
            });

        }

        // Insert Review
        await db.query(
            `INSERT INTO request_reviews
             (request_id, student_id, rating, review)
             VALUES (?, ?, ?, ?)`,
            [
                requestId,
                studentId,
                Number(rating),
                cleanReview
            ]
        );

        return res.status(201).json({
            success: true,
            message: "Rating and review submitted successfully."
        });

    } catch (error) {

        if (error.code === "ER_DUP_ENTRY") {

            return res.status(409).json({
                success: false,
                message: "You have already reviewed this request."
            });

        }

        console.error("Review Submission Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Could not submit your review."
        });

    }

});


module.exports = router;
