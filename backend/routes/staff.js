
const express = require("express");
const router = express.Router();
const db = require("../db");

// =====================================
// STAFF AUTHENTICATION
// =====================================

function requireStaff(req, res, next) {

    if (!req.session.user) {
        return res.status(401).json({
            success: false,
            message: "Please login first."
        });
    }

    if (req.session.user.role !== "Staff") {
        return res.status(403).json({
            success: false,
            message: "Staff access required."
        });
    }

    next();
}

router.use(requireStaff);


// =====================================
// 0. GET STAFF / TECHNICIAN PROFILE
// =====================================

router.get("/profile", async (req, res) => {

    try {

        const staffId = req.session.user.id;

        const [technicians] = await db.query(
            `SELECT
                u.full_name,
                tp.technician_code,
                tp.working_field,
                tp.availability
             FROM users u
             JOIN technician_profiles tp
                ON u.id = tp.user_id
             WHERE u.id = ?`,
            [staffId]
        );

        if (technicians.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Technician profile not found."
            });
        }

        res.json({
            success: true,
            technician: technicians[0]
        });

    } catch (error) {

        console.error("Staff Profile Error:", error);

        res.status(500).json({
            success: false,
            message: "Could not load technician profile."
        });

    }

});


// =====================================
// 1. STAFF DASHBOARD STATISTICS
// =====================================

router.get("/dashboard/stats", async (req, res) => {

    try {

        const staffId = req.session.user.id;

        const [stats] = await db.query(
            `SELECT
                COUNT(*) AS totalAssigned,
                SUM(status = 'Pending') AS pendingRequests,
                SUM(status = 'In Progress') AS inProgressRequests,
                SUM(status = 'Resolved') AS completedRequests
             FROM service_requests
             WHERE assigned_to = ?`,
            [staffId]
        );

        res.json({
            success: true,
            stats: stats[0]
        });

    } catch (error) {

        console.error("Staff Stats Error:", error);

        res.status(500).json({
            success: false,
            message: "Could not load staff statistics."
        });

    }

});


// =====================================
// 2. GET STAFF ASSIGNED REQUESTS
// =====================================

router.get("/requests", async (req, res) => {

    try {

        const staffId = req.session.user.id;

        const [requests] = await db.query(
            `SELECT
                sr.id,
                sr.title,
                sr.description,
                sr.location,
                sr.status,
                sr.created_at,
                u.full_name,
                u.student_id,
                u.email,
                rc.category_name
             FROM service_requests sr
             JOIN users u ON sr.student_id = u.id
             JOIN request_categories rc ON sr.category_id = rc.id
             WHERE sr.assigned_to = ?
             ORDER BY sr.created_at DESC`,
            [staffId]
        );

        res.json({
            success: true,
            requests
        });

    } catch (error) {

        console.error("Staff Requests Error:", error);

        res.status(500).json({
            success: false,
            message: "Could not load assigned requests."
        });

    }

});


// =====================================
// 3. UPDATE ASSIGNED REQUEST STATUS
// WITH STUDENT NOTIFICATION
// =====================================

router.patch("/requests/:id/status", async (req, res) => {

    const connection = await db.getConnection();

    try {

        const staffId = req.session.user.id;
        const requestId = Number(req.params.id);
        const { status } = req.body;

        const allowedStatuses = [
            "Assigned",
            "In Progress",
            "Resolved"
        ];

        // Validate Request ID
        if (!Number.isInteger(requestId) || requestId <= 0) {

            return res.status(400).json({
                success: false,
                message: "Invalid request ID."
            });

        }

        // Validate Status
        if (!allowedStatuses.includes(status)) {

            return res.status(400).json({
                success: false,
                message: "Invalid request status."
            });

        }

        await connection.beginTransaction();

        // Get Assigned Request
        const [requests] = await connection.query(
            `SELECT
                id,
                student_id,
                title,
                status
             FROM service_requests
             WHERE id = ? AND assigned_to = ?
             FOR UPDATE`,
            [requestId, staffId]
        );

        if (requests.length === 0) {

            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: "Assigned request not found."
            });

        }

        const request = requests[0];

        // Update Request Status
        await connection.query(
            `UPDATE service_requests
             SET status = ?
             WHERE id = ? AND assigned_to = ?`,
            [status, requestId, staffId]
        );


        // Create Notification Only If Status Changes
        if (request.status !== status) {

            let notificationTitle = "";
            let notificationMessage = "";

            if (status === "In Progress") {

                notificationTitle = "Request In Progress";

                notificationMessage =
                    `Your service request "${request.title}" is now in progress.`;

            } else if (status === "Resolved") {

                notificationTitle = "Request Resolved";

                notificationMessage =
                    `Your service request "${request.title}" has been resolved.`;

            } else if (status === "Assigned") {

                notificationTitle = "Request Updated";

                notificationMessage =
                    `Your service request "${request.title}" has been updated.`;

            }


            // Insert Student Notification
            await connection.query(
                `INSERT INTO notifications
                 (student_id, request_id, title, message)
                 VALUES (?, ?, ?, ?)`,
                [
                    request.student_id,
                    requestId,
                    notificationTitle,
                    notificationMessage
                ]
            );

        }

        await connection.commit();

        res.json({
            success: true,
            message: "Request status updated successfully."
        });

    } catch (error) {

        await connection.rollback();

        console.error("Staff Status Update Error:", error);

        res.status(500).json({
            success: false,
            message: "Could not update request status."
        });

    } finally {

        connection.release();

    }

});


module.exports = router;
