

const express = require("express");

const chatController = require("../controllers/chatController");
const authMiddleware = require("../middleware/authMiddleware");
const { multerMiddleware } = require("../config/cloudinaryConfig");

const router = express.Router();
console.log("CHAT ROUTER FILE LOADED");

// Send a message
router.post(
    "/send-message",
    authMiddleware,
    multerMiddleware,
    chatController.sendMessage
);

// Get all conversations
router.get("/conversations", authMiddleware, chatController.getConversation);

// Get messages from a conversation
router.get(
    "/conversations/:conversationId/messages",
    authMiddleware,
    chatController.getMessages
);

// Mark messages as read
router.put(
    "/messages/read",
    authMiddleware,
    chatController.markAsRead
);

// Delete a message
router.delete(
    "/messages/:messageId",
    authMiddleware,
    chatController.deleteMessage
);

module.exports = router;
