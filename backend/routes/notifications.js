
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
            message: "Only students can access notifications."
        });
    }

    next();
}


// GET ALL STUDENT NOTIFICATIONS
router.get("/", requireStudent, async (req, res) => {

    try {

        const studentId = req.session.user.id;

        const [notifications] = await db.query(
            `SELECT
                id,
                request_id,
                title,
                message,
                is_read,
                created_at
             FROM notifications
             WHERE student_id = ?
             ORDER BY created_at DESC`,
            [studentId]
        );

        const unreadCount = notifications.filter(
            notification => !notification.is_read
        ).length;

        return res.json({
            success: true,
            notifications,
            unreadCount
        });

    } catch (error) {

        console.error("Notification Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Could not load notifications."
        });

    }

});


// MARK A NOTIFICATION AS READ
router.patch("/:id/read", requireStudent, async (req, res) => {

    try {

        const studentId = req.session.user.id;
        const notificationId = req.params.id;

        const [result] = await db.query(
            `UPDATE notifications
             SET is_read = TRUE
             WHERE id = ? AND student_id = ?`,
            [notificationId, studentId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Notification not found."
            });
        }

        return res.json({
            success: true,
            message: "Notification marked as read."
        });

    } catch (error) {

        console.error("Mark Read Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Could not update notification."
        });

    }

});


// MARK ALL NOTIFICATIONS AS READ
router.patch("/read-all", requireStudent, async (req, res) => {

    try {

        const studentId = req.session.user.id;

        await db.query(
            `UPDATE notifications
             SET is_read = TRUE
             WHERE student_id = ? AND is_read = FALSE`,
            [studentId]
        );

        return res.json({
            success: true,
            message: "All notifications marked as read."
        });

    } catch (error) {

        console.error("Mark All Read Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Could not update notifications."
        });

    }

});


module.exports = router;
