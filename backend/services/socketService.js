
const { Server } = require("socket.io");
const User = require("../models/User");
const Message = require("../models/Message");
const handleVideoCallEvent = require("./video-call-events");
const socketMiddleware = require("../middleware/socketMiddleware");

// Store online users
const onlineUsers = new Map();

// Store typing users
const typingUsers = new Map();

const initializeSocket = (server) => {

    const io = new Server(server, {
        cors: {
            origin: process.env.FRONTEND_URL || "http://localhost:3000",
            credentials: true,
            methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"]
        },
        pingTimeout: 60000
    });

    //middleware
    io.use(socketMiddleware);

    

    io.on("connection", (socket) => {

        console.log(`User connected: ${socket.id}`);

        let userId = null;

        // Register connected user
        socket.on("user_connected", async (connectingUserId) => {
            try {
                if (!connectingUserId) return;

                userId = connectingUserId.toString();
                socket.userId = userId;

                onlineUsers.set(userId, socket.id);

                socket.join(userId);

                await User.findByIdAndUpdate(userId, {
                    isOnline: true,
                    lastSeen: new Date()
                });

                io.emit("user_status", {
                    userId,
                    isOnline: true,
                    lastSeen: new Date()
                });

            } catch (error) {
                console.error("Error handling user connection:", error);
            }
        });

        // Get user online status
        socket.on("get_user_status", async (requestedUserId, callback) => {
            try {
                if (typeof callback !== "function") return;

                const id = requestedUserId?.toString();

                const isOnline = id ? onlineUsers.has(id) : false;

                let lastSeen = null;

                if (id && !isOnline) {
                    const user = await User.findById(id).select("lastSeen");
                    lastSeen = user?.lastSeen || null;
                }

                callback({
                    userId: id,
                    isOnline,
                    lastSeen
                });

            } catch (error) {
                console.error("Error getting user status:", error);
            }
        });

        // Send message to receiver
        socket.on("send_message", async (message) => {
            try {

                const receiverId = message.receiver?._id || message.receiver;

                if (!receiverId) return;

                io.to(receiverId.toString()).emit("receive_message", message);

            } catch (error) {
                console.error("Error sending message:", error);

                socket.emit("message_error", {
                    error: "Failed to send message"
                });
            }
        });

        // Update messages as read
        socket.on("message_read", async ({ messageIds, senderId } = {}) => {
            try {

                if (!Array.isArray(messageIds) || !senderId) return;

                await Message.updateMany(
                    {
                        _id: { $in: messageIds }
                    },
                    {
                        $set: {
                            messageStatus: "read"
                        }
                    }
                );

                io.to(senderId.toString()).emit("message_status_update", {
                    messageIds,
                    messageStatus: "read"
                });

            } catch (error) {
                console.error("Error updating message read status:", error);
            }
        });

        // Start typing indicator
        socket.on("typing_start", ({ conversationId, receiverId } = {}) => {

            if (!userId || !conversationId || !receiverId) return;

            if (!typingUsers.has(userId)) {
                typingUsers.set(userId, {});
            }

            const userTyping = typingUsers.get(userId);

            const timeoutKey = `${conversationId}_timeout`;

            userTyping[conversationId] = true;

            if (userTyping[timeoutKey]) {
                clearTimeout(userTyping[timeoutKey]);
            }

            io.to(receiverId.toString()).emit("user_typing", {
                userId,
                conversationId,
                isTyping: true
            });

            // Automatically stop typing after 3 seconds
            userTyping[timeoutKey] = setTimeout(() => {

                userTyping[conversationId] = false;

                delete userTyping[timeoutKey];

                io.to(receiverId.toString()).emit("user_typing", {
                    userId,
                    conversationId,
                    isTyping: false
                });

            }, 3000);
        });

        // Stop typing indicator
        socket.on("typing_stop", ({ conversationId, receiverId } = {}) => {

            if (!userId || !conversationId || !receiverId) return;

            const userTyping = typingUsers.get(userId);

            if (userTyping) {

                userTyping[conversationId] = false;

                const timeoutKey = `${conversationId}_timeout`;

                if (userTyping[timeoutKey]) {
                    clearTimeout(userTyping[timeoutKey]);
                    delete userTyping[timeoutKey];
                }
            }

            io.to(receiverId.toString()).emit("user_typing", {
                userId,
                conversationId,
                isTyping: false
            });
        });

        // Add, change, or remove reaction
        socket.on("add_reaction", async ({ messageId, emoji } = {}) => {
            try {

                if (!userId || !messageId || !emoji) return;

                const message = await Message.findById(messageId);

                if (!message) return;

                const senderId = message.sender.toString();
                const receiverId = message.receiver.toString();

                // Only sender or receiver can react
                if (userId !== senderId && userId !== receiverId) {
                    return;
                }

                const existingIndex = message.reactions.findIndex(
                    (reaction) => reaction.user.toString() === userId
                );

                if (existingIndex > -1) {

                    const existing = message.reactions[existingIndex];

                    if (existing.emoji === emoji) {
                        message.reactions.splice(existingIndex, 1);
                    } else {
                        existing.emoji = emoji;
                    }

                } else {

                    message.reactions.push({
                        user: userId,
                        emoji
                    });
                }

                await message.save();

                const populatedMessage = await Message.findById(messageId)
                    .populate("sender", "username profilePicture")
                    .populate("receiver", "username profilePicture")
                    .populate("reactions.user", "username");

                const reactionUpdated = {
                    messageId: populatedMessage._id.toString(),
                    reactions: populatedMessage.reactions
                };

                io.to(senderId).emit("reaction_update", reactionUpdated);

                io.to(receiverId).emit("reaction_update", reactionUpdated);

            } catch (error) {
                console.error("Error handling reaction:", error);
            }
        });

        //handle video call events
        handleVideoCallEvent(socket , io , onlineUsers);

        // Handle disconnection
        const handleDisconnected = async () => {

            if (!userId) return;

            try {

                // Avoid marking user offline if another socket replaced this one
                if (onlineUsers.get(userId) !== socket.id) return;

                onlineUsers.delete(userId);

                // Clear typing timeouts
                if (typingUsers.has(userId)) {

                    const userTyping = typingUsers.get(userId);

                    Object.keys(userTyping).forEach((key) => {

                        if (key.endsWith("_timeout")) {
                            clearTimeout(userTyping[key]);
                        }

                    });

                    typingUsers.delete(userId);
                }

                const lastSeen = new Date();

                await User.findByIdAndUpdate(userId, {
                    isOnline: false,
                    lastSeen
                });

                io.emit("user_status", {
                    userId,
                    isOnline: false,
                    lastSeen
                });

                console.log(`User ${userId} disconnected`);

            } catch (error) {
                console.error("Error handling disconnection:", error);
            }
        };

        socket.on("disconnect", handleDisconnected);

    });

    // Make online user information available to other modules
    io.onlineUsers = onlineUsers;
    io.socketUserMap = onlineUsers;

    return io;
};

module.exports = initializeSocket;
