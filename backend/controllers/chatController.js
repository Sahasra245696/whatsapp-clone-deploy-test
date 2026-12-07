/*
const { uploadFileToCloudinary } = require("../config/cloudinaryConfig");
const Conversation = require("../models/Conversation");
const response = require("../utils/responseHandler");
const Message = require("../models/Message");

exports.sendMessage = async (req, res) => {
    try {
        const { senderId, receiverId, content } = req.body;
        const file = req.file;

        if (!senderId || !receiverId) {
            return response(res, 400, "Sender and receiver are required");
        }

        const userId = req.user?.userId;

        if (!userId || senderId.toString() !== userId.toString()) {
            return response(res, 403, "Unauthorized sender");
        }

        if (senderId.toString() === receiverId.toString()) {
            return response(res, 400, "Cannot send a message to yourself");
        }

        if (!file && !content?.trim()) {
            return response(res, 400, "Message content is required");
        }

        if (
            file &&
            !file.mimetype.startsWith("image/") &&
            !file.mimetype.startsWith("video/")
        ) {
            return response(res, 400, "Unsupported file type");
        }

        const participants = [senderId, receiverId].sort();

        let conversation = await Conversation.findOne({
            participants: { $all: participants, $size: 2 }
        });

        if (!conversation) {
            conversation = new Conversation({ participants });
            await conversation.save();
        }

        let imageOrVideoUrl = null;
        let contentType = "text";

        if (file) {
            const uploadFile = await uploadFileToCloudinary(file);

            if (!uploadFile?.secure_url) {
                return response(res, 400, "Failed to upload media");
            }

            imageOrVideoUrl = uploadFile.secure_url;
            contentType = file.mimetype.startsWith("image/")
                ? "image"
                : "video";
        }

        const newMessage = new Message({
            conversation: conversation._id,
            sender: senderId,
            receiver: receiverId,
            content: content || "",
            contentType,
            imageOrVideoUrl,
            messageStatus: "sent"
        });

        await newMessage.save();

        conversation.lastMessage = newMessage._id;
        conversation.unreadCount = (conversation.unreadCount || 0) + 1;

        await conversation.save();

        const populatedMessage = await Message.findById(newMessage._id)
            .populate("sender", "username profilePicture")
            .populate("receiver", "username profilePicture");

        if (req.io && req.socketUserMap) {
            const receiverSocketId = req.socketUserMap.get(
                receiverId.toString()
            );

            if (receiverSocketId) {
                req.io.to(receiverSocketId).emit(
                    "receiver_message",
                    populatedMessage
                );

                newMessage.messageStatus = "delivered";
                await newMessage.save();

                populatedMessage.messageStatus = "delivered";
            }
        }

        return response(
            res,
            201,
            "Message sent successfully",
            populatedMessage
        );
    } catch (error) {
        console.error("Send message error:", error);
        return response(res, 500, "Internal server error");
    }
};

exports.getConversation = async (req, res) => {
    try {
        const userId = req.user?.userId;

        if (!userId) {
            return response(res, 401, "Unauthorized");
        }

        const conversations = await Conversation.find({
            participants: userId
        })
            .populate(
                "participants",
                "username profilePicture isOnline lastSeen"
            )
            .populate({
                path: "lastMessage",
                populate: {
                    path: "sender receiver",
                    select: "username profilePicture"
                }
            })
            .sort({ updatedAt: -1 });

        return response(
            res,
            200,
            "Conversations retrieved successfully",
            conversations
        );
    } catch (error) {
        console.error("Get conversations error:", error);
        return response(res, 500, "Internal server error");
    }
};

exports.getMessages = async (req, res) => {
    const { conversationId } = req.params;

    try {
        const userId = req.user?.userId;

        if (!userId) {
            return response(res, 401, "Unauthorized");
        }

        const conversation = await Conversation.findById(conversationId);

        if (!conversation) {
            return response(res, 404, "Conversation not found");
        }

        const isParticipant = conversation.participants.some(
            id => id.toString() === userId.toString()
        );

        if (!isParticipant) {
            return response(
                res,
                403,
                "Not authorized to view this conversation"
            );
        }

        await Message.updateMany(
            {
                conversation: conversationId,
                receiver: userId,
                messageStatus: { $in: ["sent", "delivered"] }
            },
            {
                $set: { messageStatus: "read" }
            }
        );

        const updatedMessages = await Message.find({
            conversation: conversationId
        })
            .populate("sender", "username profilePicture")
            .populate("receiver", "username profilePicture")
            .sort({ createdAt: 1 });

        conversation.unreadCount = 0;
        await conversation.save();

        return response(
            res,
            200,
            "Messages retrieved successfully",
            updatedMessages
        );
    } catch (error) {
        console.error("Get messages error:", error);
        return response(res, 500, "Internal server error");
    }
};

exports.markAsRead = async (req, res) => {
    const { messageIds, messageId } = req.body;

    try {
        const userId = req.user?.userId;

        if (!userId) {
            return response(res, 401, "Unauthorized");
        }

        const ids = messageIds || (messageId ? [messageId] : []);

        if (!Array.isArray(ids) || ids.length === 0) {
            return response(res, 400, "Message IDs are required");
        }

        const messages = await Message.find({
            _id: { $in: ids },
            receiver: userId,
            messageStatus: { $ne: "read" }
        });

        if (messages.length === 0) {
            return response(res, 200, "No unread messages found", []);
        }

        await Message.updateMany(
            {
                _id: { $in: messages.map(msg => msg._id) },
                receiver: userId
            },
            {
                $set: { messageStatus: "read" }
            }
        );

        if (req.io && req.socketUserMap) {
            for (const msg of messages) {
                const senderSocketId = req.socketUserMap.get(
                    msg.sender.toString()
                );

                if (senderSocketId) {
                    req.io.to(senderSocketId).emit("message_read", {
                        _id: msg._id,
                        messageStatus: "read"
                    });
                }
            }
        }

        return response(
            res,
            200,
            "Messages marked as read",
            messages.map(msg => ({
                _id: msg._id,
                messageStatus: "read"
            }))
        );
    } catch (error) {
        console.error("Mark messages as read error:", error);
        return response(res, 500, "Internal server error");
    }
};

exports.deleteMessage = async (req, res) => {
    const { messageId } = req.params;

    try {
        const userId = req.user?.userId;

        if (!userId) {
            return response(res, 401, "Unauthorized");
        }

        const message = await Message.findById(messageId);

        if (!message) {
            return response(res, 404, "Message not found");
        }

        if (message.sender.toString() !== userId.toString()) {
            return response(res, 403, "Unauthorized");
        }

        await message.deleteOne();

        if (req.io && req.socketUserMap) {
            const receiverSocketId = req.socketUserMap.get(
                message.receiver.toString()
            );

            if (receiverSocketId) {
                req.io.to(receiverSocketId).emit(
                    "message_deleted",
                    messageId
                );
            }
        }

        return response(res, 200, "Message deleted successfully");
    } catch (error) {
        console.error("Delete message error:", error);
        return response(res, 500, "Internal server error");
    }
};
*/

const { response } = require("../utils/responseHandler");
const { uploadFileToCloudinary } = require("../config/cloudinaryConfig");
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");

// SEND MESSAGE
exports.sendMessage = async (req, res) => {
    try {
        const senderId = req.user.userId;
        const receiverId = req.body.receiverId || req.body.receiver_Id;
        const content = req.body.content;
        const messageStatus = req.body.messageStatus || "send";
        const file = req.file;

        if (!receiverId) {
            return response(res, 400, "Receiver ID is required");
        }

        const participants = [senderId, receiverId].sort();

        let conversation = await Conversation.findOne({
            participants: participants
        });

        if (!conversation) {
            conversation = new Conversation({ participants });
            await conversation.save();
        }

        let imageOrVideoUrl = null;
        let contentType = null;

        if (file) {
            const uploadFile = await uploadFileToCloudinary(file);

            if (!uploadFile || !uploadFile.secure_url) {
                return response(res, 400, "Failed to upload media");
            }

            imageOrVideoUrl = uploadFile.secure_url;

            if (file.mimetype.startsWith("image")) {
                contentType = "image";
            } else if (file.mimetype.startsWith("video")) {
                contentType = "video";
            } else {
                return response(res, 400, "Unsupported file type");
            }
        } else if (content && content.trim()) {
            contentType = "text";
        } else {
            return response(res, 400, "Message content is required");
        }

        const message = new Message({
            conversation: conversation._id,
            sender: senderId,
            receiver: receiverId,
            content,
            contentType,
            imageOrVideoUrl,
            messageStatus
        });

        await message.save();

        conversation.lastMessage = message._id;
        conversation.unreadCount = (conversation.unreadCount || 0) + 1;
        await conversation.save();

        let populatedMessage = await Message.findById(message._id)
            .populate("sender", "username profilePicture")
            .populate("receiver", "username profilePicture");

        if (req.io && req.socketUserMap) {
            const receiverSocketId = req.socketUserMap.get(receiverId.toString());

            if (receiverSocketId) {
                message.messageStatus = "delivered";
                await message.save();

                populatedMessage = await Message.findById(message._id)
                    .populate("sender", "username profilePicture")
                    .populate("receiver", "username profilePicture");

                req.io.to(receiverSocketId).emit(
                    "receive_message",
                    populatedMessage
                );
            }
        }

        return response(
            res,
            201,
            "Message sent successfully",
            populatedMessage
        );

    } catch (error) {
        console.error("Error sending message:", error);
        return response(res, 500, "Internal Server Error");
    }
};


// GET CONVERSATIONS
exports.getConversation = async (req, res) => {
    try {
        const userId = req.user.userId;

        const conversations = await Conversation.find({
            participants: userId
        })
            .populate(
                "participants",
                "username profilePicture isOnline lastSeen"
            )
            .populate({
                path: "lastMessage",
                populate: {
                    path: "sender receiver",
                    select: "username profilePicture"
                }
            })
            .sort({ updatedAt: -1 });

        return response(
            res,
            200,
            "Conversations retrieved successfully",
            conversations
        );

    } catch (error) {
        console.error("Error fetching conversations:", error);
        return response(res, 500, "Internal Server Error");
    }
};


// GET MESSAGES
exports.getMessages = async (req, res) => {
    try {
        const { conversationId } = req.params;
        const userId = req.user.userId;

        const conversation = await Conversation.findById(conversationId);

        if (!conversation) {
            return response(res, 404, "Conversation not found");
        }

        const isParticipant = conversation.participants.some(
            participant => participant.toString() === userId.toString()
        );

        if (!isParticipant) {
            return response(
                res,
                403,
                "Not authorized to view this conversation"
            );
        }

        const messages = await Message.find({
            conversation: conversationId
        })
            .populate("sender", "username profilePicture")
            .populate("receiver", "username profilePicture")
            .sort({ createdAt: 1 });

        await Message.updateMany(
            {
                conversation: conversationId,
                receiver: userId,
                messageStatus: { $in: ["send", "delivered"] }
            },
            {
                $set: { messageStatus: "read" }
            }
        );

        conversation.unreadCount = 0;
        await conversation.save();

        return response(
            res,
            200,
            "Messages retrieved successfully",
            messages
        );

    } catch (error) {
        console.error("Error fetching messages:", error);
        return response(res, 500, "Internal Server Error");
    }
};


// MARK MESSAGES AS READ
exports.markAsRead = async (req, res) => {
    try {
        const { messageIds } = req.body;
        const userId = req.user.userId;

        if (!Array.isArray(messageIds) || messageIds.length === 0) {
            return response(res, 400, "Message IDs are required");
        }

        const messages = await Message.find({
            _id: { $in: messageIds },
            receiver: userId
        });

        await Message.updateMany(
            {
                _id: { $in: messageIds },
                receiver: userId
            },
            {
                $set: { messageStatus: "read" }
            }
        );

        if (req.io && req.socketUserMap) {
            for (const message of messages) {
                const senderSocketId = req.socketUserMap.get(
                    message.sender.toString()
                );

                if (senderSocketId) {
                    req.io.to(senderSocketId).emit("message_read", {
                        _id: message._id,
                        messageStatus: "read"
                    });
                }
            }
        }

        return response(res, 200, "Messages marked as read", messages);

    } catch (error) {
        console.error("Error marking messages as read:", error);
        return response(res, 500, "Internal Server Error");
    }
};


// DELETE MESSAGE
exports.deleteMessage = async (req, res) => {
    try {
        const { messageId } = req.params;
        const userId = req.user.userId;

        const message = await Message.findById(messageId);

        if (!message) {
            return response(res, 404, "Message not found");
        }

        if (message.sender.toString() !== userId.toString()) {
            return response(
                res,
                403,
                "Not authorized to delete this message"
            );
        }

        if (req.io && req.socketUserMap) {
            const receiverSocketId = req.socketUserMap.get(
                message.receiver.toString()
            );

            if (receiverSocketId) {
                req.io.to(receiverSocketId).emit("message_deleted", messageId);
            }
        }

        await message.deleteOne();

        return response(res, 200, "Message deleted successfully");

    } catch (error) {
        console.error("Error deleting message:", error);
        return response(res, 500, "Internal Server Error");
    }
};
