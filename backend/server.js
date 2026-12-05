
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const path = require("path");
const session = require("express-session");
const db = require("./db");

const authRoutes = require("./routes/auth");
const requestRoutes = require("./routes/requests");

const app = express();

const adminRoutes = require("./routes/admin");
const staffRoutes = require("./routes/staff");
const notificationRoutes = require("./routes/notifications");   

if (!process.env.SESSION_SECRET) {
    throw new Error("SESSION_SECRET is missing in .env");
}

// Middleware
app.use(cors({
    origin: "http://localhost:3000",
    credentials: true
}));

app.use(express.json());

// Session Configuration
app.use(session({
    name: "connect.sid",
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: false,
        sameSite: "lax",
        maxAge: 24 * 60 * 60 * 1000
    }
}));


app.use("/api/admin", adminRoutes);

app.use("/api/staff", staffRoutes);

app.use("/api/notifications", notificationRoutes);

// Frontend Files
app.use(express.static(path.join(__dirname, "../frontend")));

// Authentication API
app.use("/api/auth", authRoutes);

// Service Request API
app.use("/api/requests", requestRoutes);

// Home Route
app.get("/", (req, res) => {
    res.json({
        message: "Welcome to CampusConnect!",
        project: "Campus Service Request Management System",
        status: "Running Successfully"
    });
});

// Database Test
app.get("/db-test", async (req, res) => {
    try {
        const [rows] = await db.query(`
    SELECT
        DATABASE() AS database_name,
        @@hostname AS hostname,
        @@port AS port,
        @@server_uuid AS server_uuid
`);

        res.json({
    message: "MySQL Connected Successfully!",
    database: rows[0].database_name,
    hostname: rows[0].hostname,
    port: rows[0].port,
    server_uuid: rows[0].server_uuid
});

    } catch (error) {
        console.error("Database Error:", error.message);

        res.status(500).json({
            error: "Database connection failed"
        });
    }
});

// Start Server
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(
        `CampusConnect server running at http://localhost:${PORT}`
    );
});
