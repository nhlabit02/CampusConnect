
const express = require("express");
const bcrypt = require("bcryptjs");
const db = require("../db");

const router = express.Router();


// =====================================
// CREATE LOGIN SESSION
// =====================================

function createLoginSession(req, res, user) {

    req.session.regenerate((error) => {

        if (error) {

            console.error("Session Error:", error);

            return res.status(500).json({
                success: false,
                message: "Could not create login session."
            });
        }

        req.session.user = {
            id: user.id,
            full_name: user.full_name,
            student_id: user.student_id,
            email: user.email,
            role: user.role
        };

        req.session.save((saveError) => {

            if (saveError) {

                console.error("Session Save Error:", saveError);

                return res.status(500).json({
                    success: false,
                    message: "Could not save login session."
                });
            }

            return res.json({
                success: true,
                message: "Login successful!",
                user: req.session.user
            });

        });

    });

}


// =====================================
// STUDENT REGISTRATION
// =====================================

router.post("/register", async (req, res) => {

    try {

        const {
            full_name,
            student_id,
            email,
            password,
            confirm_password
        } = req.body;

        if (
            !full_name ||
            !student_id ||
            !email ||
            !password ||
            !confirm_password
        ) {

            return res.status(400).json({
                success: false,
                message: "Please fill in all fields."
            });

        }

        if (
            typeof email !== "string" ||
            typeof password !== "string"
        ) {

            return res.status(400).json({
                success: false,
                message: "Invalid input."
            });

        }

        if (password.length < 8) {

            return res.status(400).json({
                success: false,
                message: "Password must be at least 8 characters."
            });

        }

        if (password !== confirm_password) {

            return res.status(400).json({
                success: false,
                message: "Passwords do not match."
            });

        }

        // Email validation

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        const cleanEmail = email.trim().toLowerCase();
        const cleanStudentId = String(student_id).trim();

        if (!emailPattern.test(cleanEmail)) {

            return res.status(400).json({
                success: false,
                message: "Please enter a valid email."
            });

        }

        const [existingUsers] = await db.query(
            "SELECT id FROM users WHERE email = ? OR student_id = ?",
            [cleanEmail, cleanStudentId]
        );

        if (existingUsers.length > 0) {

            return res.status(409).json({
                success: false,
                message: "Email or Student ID already exists."
            });

        }

        const passwordHash = await bcrypt.hash(password, 12);

        await db.query(
            `INSERT INTO users
            (full_name, student_id, email, password_hash, role)
            VALUES (?, ?, ?, ?, ?)`,
            [
                full_name.trim(),
                cleanStudentId,
                cleanEmail,
                passwordHash,
                "Student"
            ]
        );

        return res.status(201).json({
            success: true,
            message: "Student account created successfully!"
        });

    } catch (error) {

        console.error("Registration Error:", error.message);

        if (error.code === "ER_DUP_ENTRY") {

            return res.status(409).json({
                success: false,
                message: "Email or Student ID already exists."
            });

        }

        return res.status(500).json({
            success: false,
            message: "Registration failed."
        });

    }

});


// =====================================
// STUDENT LOGIN
// =====================================

router.post("/login", async (req, res) => {

    try {

        const { email, password } = req.body;

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password
        ) {

            return res.status(400).json({
                success: false,
                message: "Please enter email and password."
            });

        }

        const cleanEmail = email.trim().toLowerCase();

        const [users] = await db.query(
            `SELECT id, full_name, student_id,
                    email, password_hash, role
             FROM users
             WHERE email = ?`,
            [cleanEmail]
        );

        if (users.length === 0) {

            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });

        }

        const user = users[0];

        if (user.role !== "Student") {

            return res.status(403).json({
                success: false,
                message: "Please use your designated login page."
            });

        }

        const passwordMatch = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!passwordMatch) {

            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });

        }

        createLoginSession(req, res, user);

    } catch (error) {

        console.error("Student Login Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Login failed. Please try again."
        });

    }

});


// =====================================
// ADMIN LOGIN
// =====================================

router.post("/admin-login", async (req, res) => {

    try {

        const { email, password } = req.body;

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password
        ) {

            return res.status(400).json({
                success: false,
                message: "Please enter admin email and password."
            });

        }

        const cleanEmail = email.trim().toLowerCase();

        const [users] = await db.query(
            `SELECT id, full_name, student_id,
                    email, password_hash, role
             FROM users
             WHERE email = ?`,
            [cleanEmail]
        );

        if (users.length === 0) {

            return res.status(401).json({
                success: false,
                message: "Invalid admin email or password."
            });

        }

        const user = users[0];

        if (user.role !== "Admin") {

            return res.status(403).json({
                success: false,
                message: "Access denied. Admin account required."
            });

        }

        const passwordMatch = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!passwordMatch) {

            return res.status(401).json({
                success: false,
                message: "Invalid admin email or password."
            });

        }

        createLoginSession(req, res, user);

    } catch (error) {

        console.error("Admin Login Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Admin login failed. Please try again."
        });

    }

});


// =====================================
// STAFF LOGIN
// =====================================

router.post("/staff-login", async (req, res) => {

    try {

        const { email, password } = req.body;

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password
        ) {

            return res.status(400).json({
                success: false,
                message: "Please enter staff email and password."
            });

        }

        const cleanEmail = email.trim().toLowerCase();

        const [users] = await db.query(
            `SELECT id, full_name, student_id,
                    email, password_hash, role
             FROM users
             WHERE email = ?`,
            [cleanEmail]
        );

        if (users.length === 0) {

            return res.status(401).json({
                success: false,
                message: "Invalid staff email or password."
            });

        }

        const user = users[0];

        // Only Staff accounts can use Staff Login

        if (user.role !== "Staff") {

            return res.status(403).json({
                success: false,
                message: "Access denied. Staff account required."
            });

        }

        const passwordMatch = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!passwordMatch) {

            return res.status(401).json({
                success: false,
                message: "Invalid staff email or password."
            });

        }

        createLoginSession(req, res, user);

    } catch (error) {

        console.error("Staff Login Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Staff login failed. Please try again."
        });

    }

});


// =====================================
// CHECK CURRENT LOGIN
// =====================================

router.get("/me", (req, res) => {

    if (!req.session.user) {

        return res.status(401).json({
            success: false,
            message: "Please login first."
        });

    }

    return res.json({
        success: true,
        user: req.session.user
    });

});


// =====================================
// CHECK ADMIN LOGIN
// =====================================

router.get("/admin/me", (req, res) => {

    if (
        !req.session.user ||
        req.session.user.role !== "Admin"
    ) {

        return res.status(403).json({
            success: false,
            message: "Admin access required."
        });

    }

    return res.json({
        success: true,
        user: req.session.user
    });

});


// =====================================
// CHECK STAFF LOGIN
// =====================================

router.get("/staff/me", (req, res) => {

    if (
        !req.session.user ||
        req.session.user.role !== "Staff"
    ) {

        return res.status(403).json({
            success: false,
            message: "Staff access required."
        });

    }

    return res.json({
        success: true,
        user: req.session.user
    });

});


// =====================================
// LOGOUT
// =====================================

router.post("/logout", (req, res) => {

    req.session.destroy((error) => {

        if (error) {

            return res.status(500).json({
                success: false,
                message: "Logout failed."
            });

        }

        res.clearCookie("connect.sid");

        return res.json({
            success: true,
            message: "Logged out successfully!"
        });

    });

});


module.exports = router;
