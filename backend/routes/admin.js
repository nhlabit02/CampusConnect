
const express = require("express");
const router = express.Router();
const db = require("../db");

// Admin Authentication Middleware
function requireAdmin(req, res, next) {
    if (!req.session.user) {
        return res.status(401).json({
            success: false,
            message: "Please login first."
        });
    }

    if (req.session.user.role !== "Admin") {
        return res.status(403).json({
            success: false,
            message: "Admin access required."
        });
    }

    next();
}

router.use(requireAdmin);


// 1. Dashboard Statistics
router.get("/dashboard/stats", async (req, res) => {
    try {
        const [requestStats] = await db.query(`
            SELECT
                COUNT(*) AS totalRequests,
                SUM(status = 'Pending') AS pendingRequests,
                SUM(status = 'Assigned') AS assignedRequests,
                SUM(status = 'In Progress') AS inProgressRequests,
                SUM(status = 'Resolved') AS resolvedRequests
            FROM service_requests
        `);

        const [studentStats] = await db.query(`
            SELECT COUNT(*) AS totalStudents
            FROM users
            WHERE role = 'Student'
        `);

        res.json({
            success: true,
            stats: {
                ...requestStats[0],
                totalStudents: studentStats[0].totalStudents
            }
        });

    } catch (error) {
        console.error("Dashboard Stats Error:", error);

        res.status(500).json({
            success: false,
            message: "Could not load dashboard statistics."
        });
    }
});


// 2. Get All Service Requests
router.get("/requests", async (req, res) => {
    try {
        const [requests] = await db.query(`
            SELECT
                sr.id,
                sr.title,
                sr.description,
                sr.location,
                sr.status,
                sr.created_at,
                sr.assigned_to,

                u.full_name,
                u.student_id,
                u.email,

                rc.category_name,

                technician.full_name AS technician_name,
                tp.technician_code,
                tp.working_field,
                tp.availability AS technician_availability

            FROM service_requests sr

            JOIN users u
                ON sr.student_id = u.id

            JOIN request_categories rc
                ON sr.category_id = rc.id

            LEFT JOIN users technician
                ON sr.assigned_to = technician.id

            LEFT JOIN technician_profiles tp
                ON technician.id = tp.user_id

            ORDER BY sr.created_at DESC
        `);

        res.json({
            success: true,
            requests
        });

    } catch (error) {
        console.error("Admin Requests Error:", error);

        res.status(500).json({
            success: false,
            message: "Could not load service requests."
        });
    }
});


// 3. Update Request Status
router.patch("/requests/:id/status", async (req, res) => {
    const connection = await db.getConnection();

    try {
        const requestId = Number(req.params.id);
        const { status } = req.body;

        const allowedStatuses = [
            "Pending",
            "Assigned",
            "In Progress",
            "Resolved"
        ];

        if (!Number.isInteger(requestId) || requestId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid request ID."
            });
        }

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid request status."
            });
        }

        await connection.beginTransaction();

        const [requests] = await connection.query(
            `SELECT assigned_to FROM service_requests
             WHERE id = ? FOR UPDATE`,
            [requestId]
        );

        if (requests.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: "Request not found."
            });
        }

        const assignedTechnician = requests[0].assigned_to;

        await connection.query(
            `UPDATE service_requests
             SET status = ?
             WHERE id = ?`,
            [status, requestId]
        );

        // Release technician when request is resolved
        if (status === "Resolved" && assignedTechnician) {
            await connection.query(
                `UPDATE technician_profiles
                 SET availability = 'Available'
                 WHERE user_id = ?`,
                [assignedTechnician]
            );
        }

        await connection.commit();

        res.json({
            success: true,
            message: "Request status updated successfully."
        });

    } catch (error) {
        await connection.rollback();

        console.error("Status Update Error:", error);

        res.status(500).json({
            success: false,
            message: "Could not update request status."
        });

    } finally {
        connection.release();
    }
});


// 4. Get All Students
router.get("/students", async (req, res) => {
    try {
        const [students] = await db.query(`
            SELECT id, full_name, student_id, email
            FROM users
            WHERE role = 'Student'
            ORDER BY full_name ASC
        `);

        res.json({
            success: true,
            students
        });

    } catch (error) {
        console.error("Admin Students Error:", error);

        res.status(500).json({
            success: false,
            message: "Could not load students."
        });
    }
});


// 5. Get All Technicians
router.get("/technicians", async (req, res) => {
    try {
        const [technicians] = await db.query(`
            SELECT
                u.id,
                u.full_name,
                u.email,
                tp.technician_code,
                tp.working_field,
                tp.availability

            FROM technician_profiles tp

            JOIN users u
                ON tp.user_id = u.id

            WHERE u.role = 'Staff'

            ORDER BY u.full_name ASC
        `);

        res.json({
            success: true,
            technicians
        });

    } catch (error) {
        console.error("Admin Technicians Error:", error);

        res.status(500).json({
            success: false,
            message: "Could not load technicians."
        });
    }
});


// 6. Assign Service Request to a Technician
router.patch("/requests/:id/assign", async (req, res) => {
    const connection = await db.getConnection();

    try {
        const requestId = Number(req.params.id);
        const technicianId = Number(req.body.technicianId);
        const adminId = req.session.user.id;

        if (!Number.isInteger(requestId) || requestId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid request ID."
            });
        }

        if (!Number.isInteger(technicianId) || technicianId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Please select a valid technician."
            });
        }

        if (!Number.isInteger(Number(adminId)) || Number(adminId) <= 0) {
            return res.status(401).json({
                success: false,
                message: "Admin session ID is missing."
            });
        }

        await connection.beginTransaction();

        // Check request
const [requests] = await connection.query(`
    SELECT id, student_id, title, assigned_to, status
    FROM service_requests
    WHERE id = ?
    FOR UPDATE
`, [requestId]);

        if (requests.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: "Service request not found."
            });
        }

        // Do not assign an already assigned request
        if (requests[0].assigned_to !== null) {
            await connection.rollback();

            return res.status(409).json({
                success: false,
                message: "This request is already assigned."
            });
        }

        // Check technician
        const [technicians] = await connection.query(`
            SELECT tp.user_id
            FROM technician_profiles tp

            JOIN users u
                ON tp.user_id = u.id

            WHERE tp.user_id = ?
            AND u.role = 'Staff'
            AND tp.availability = 'Available'

            FOR UPDATE
        `, [technicianId]);

        if (technicians.length === 0) {
            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: "Technician is not available."
            });
        }

        // Assign request
        await connection.query(`
            UPDATE service_requests
            SET assigned_to = ?,
                status = 'Assigned'
            WHERE id = ?
        `, [technicianId, requestId]);

        // Mark technician as Busy
        await connection.query(`
            UPDATE technician_profiles
            SET availability = 'Busy'
            WHERE user_id = ?
        `, [technicianId]);

        // Save assignment history
        await connection.query(`
            INSERT INTO request_assignment_history
            (request_id, technician_id, assigned_by)
            VALUES (?, ?, ?)
        `, [requestId, technicianId, Number(adminId)]);

        // Create Notification for Student
await connection.query(`
    INSERT INTO notifications
    (student_id, request_id, title, message)
    VALUES (?, ?, ?, ?)
`, [
    requests[0].student_id,
    requestId,
    "Technician Assigned",
    `A technician has been assigned to your service request "${requests[0].title}".`
]);

        await connection.commit();

        res.json({
            success: true,
            message: "Service request assigned successfully."
        });

    } catch (error) {
        await connection.rollback();

        console.error("Technician Assignment Error:", error);

        res.status(500).json({
            success: false,
            message: "Could not assign technician."
        });

    } finally {
        connection.release();
    }
});


// 7. Get Assignment History
router.get("/requests/:id/history", async (req, res) => {
    try {
        const requestId = Number(req.params.id);

        if (!Number.isInteger(requestId) || requestId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid request ID."
            });
        }

        const [history] = await db.query(`
            SELECT
                h.id,
                h.request_id,
                h.assigned_at,

                technician.full_name AS technician_name,
                tp.technician_code,
                tp.working_field,

                admin.full_name AS assigned_by_name

            FROM request_assignment_history h

            JOIN users technician
                ON h.technician_id = technician.id

            LEFT JOIN technician_profiles tp
                ON technician.id = tp.user_id

            JOIN users admin
                ON h.assigned_by = admin.id

            WHERE h.request_id = ?

            ORDER BY h.assigned_at DESC
        `, [requestId]);

        res.json({
            success: true,
            history
        });

    } catch (error) {
        console.error("Assignment History Error:", error);

        res.status(500).json({
            success: false,
            message: "Could not load assignment history."
        });
    }
});


// 8. Get All Student Ratings and Reviews
router.get("/reviews", async (req, res) => {

    try {

        const [reviews] = await db.query(`
            SELECT
                rr.id AS review_id,
                rr.request_id,
                rr.rating,
                rr.review,
                rr.created_at AS reviewed_at,

                sr.title AS request_title,
                sr.location,
                sr.status AS request_status,

                rc.category_name,

                u.id AS student_id,
                u.full_name AS student_name,
                u.email AS student_email,
                u.student_id AS student_code

            FROM request_reviews rr

            JOIN service_requests sr
                ON rr.request_id = sr.id

            JOIN users u
                ON rr.student_id = u.id

            JOIN request_categories rc
                ON sr.category_id = rc.id

            ORDER BY rr.created_at DESC
        `);

        res.json({
            success: true,
            totalReviews: reviews.length,
            reviews
        });

    } catch (error) {

        console.error("Admin Reviews Error:", error);

        res.status(500).json({
            success: false,
            message: "Could not load student ratings and reviews."
        });

    }

});


module.exports = router;
