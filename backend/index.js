/*require("dotenv").config();

const express = require("express");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const connectDb = require("./config/dbConnect");
const http = require("http");

const authRoute = require("./routes/authRoute");
const chatRoute = require("./routes/ChatRoute");
const statusRoute = require("./routes/statusRoute");
const initializeSocket = require("./services/socketService");

const PORT = process.env.PORT || 8000;

const app = express();

// CORS configuration: allow the React frontend
const corsOption = {
    origin: "http://localhost:3000",
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
};

app.use(cors(corsOption));

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Create HTTP server
const server = http.createServer(app);

// Initialize Socket.IO
const io = initializeSocket(server);

// Attach Socket.IO to every request
app.use((req, res, next) => {
    req.io = io;
    req.socketUserMap = io.socketUserMap;
    next();
});

// API routes
app.use("/api/auth", authRoute);
app.use("/api/chats", chatRoute);
app.use("/api/status", statusRoute);

// Health check
app.get("/", (req, res) => {
    res.status(200).json({
        status: "Success",
        message: "WhatsApp Clone Backend is running",
    });
});

// Start server after MongoDB connects
const startServer = async () => {
    try {
        await connectDb();

        server.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    } catch (error) {
        console.error("Failed to start backend:", error.message);
        process.exit(1);
    }
};

startServer();
*/

const dotenv = require('dotenv');
dotenv.config();

const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const connectDb = require('./config/dbConnect');
const http = require('http');

const authRoute = require("./routes/authRoute");
const chatRoute = require("./routes/ChatRoute");
const statusRoute = require("./routes/statusRoute");

const initializeSocket = require("./services/socketService");

const PORT = process.env.PORT || 8000;

const app = express();

const corsOption = {
    origin: [
        "https://whatsapp-clone-deploy-test.vercel.app",
        "http://localhost:3000"
    ],
    credentials: true
};

console.log("CORS configured for:", corsOption.origin);

app.use(cors(corsOption));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Database connection
connectDb();

// Create HTTP server
const server = http.createServer(app);

// Initialize Socket.IO
const io = initializeSocket(server);

// Make Socket.IO available to routes
app.use((req, res, next) => {
    req.io = io;
    req.socketUserMap = io.socketUserMap;
    next();
});

// API routes
app.use('/api/auth', authRoute);
app.use('/api/chats', chatRoute);
app.use('/api/status', statusRoute);

console.log("CHAT ROUTE MOUNTED");
console.log("STATUS ROUTE MOUNTED");

// Test route
app.get('/', (req, res) => {
    res.send("WhatsApp Clone Backend is running!");
});

// Start server
server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
