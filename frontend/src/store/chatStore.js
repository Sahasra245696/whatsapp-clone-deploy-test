/*
import { create } from "zustand";
import { getSocket } from "../services/chat.Service";
import axiosInstance from "../services/url.sevice";

export const useChatStore = create((set, get) => ({
    conversations: [],
    currentConversation: null,
    currentUser: null,
    messages: [],
    loading: false,
    error: null,
    onlineUsers: new Map(),
    typingUsers: new Map(),

    // Initialize Socket.IO listeners
    initsocketListners: () => {
        const socket = getSocket();
        if (!socket) return;

        socket.off("receive_message");
        socket.off("user_typing");
        socket.off("user_status");
        socket.off("receive_send");
        socket.off("message_error");
        socket.off("message_deleted");
        socket.off("message_status_update");
        socket.off("reaction_update");

        // Receive a new message
        socket.on("receive_message", (message) => {
            get().receiveMessage(message);
        });

        // Confirm message delivery
        socket.on("receive_send", (message) => {
            set((state) => ({
                messages: state.messages.map((msg) =>
                    msg._id === message._id
                        ? { ...msg, ...message }
                        : msg
                ),
            }));
        });

        // Update message status
        socket.on("message_status_update", ({ messageId, messageStatus }) => {
            set((state) => ({
                messages: state.messages.map((msg) =>
                    msg._id === messageId
                        ? { ...msg, messageStatus }
                        : msg
                ),
            }));
        });

        // Update message reactions
        socket.on("reaction_update", ({ messageId, reactions }) => {
            set((state) => ({
                messages: state.messages.map((msg) =>
                    msg._id === messageId
                        ? { ...msg, reactions }
                        : msg
                ),
            }));
        });

        // Remove deleted message
        socket.on("message_deleted", ({ deletedMessageId }) => {
            set((state) => ({
                messages: state.messages.filter(
                    (msg) => msg._id !== deletedMessageId
                ),
            }));
        });

        // Handle message errors
        socket.on("message_error", (error) => {
            console.error("Message error:", error);
        });

        // Track typing users
        socket.on("user_typing", ({ userId, conversationId, isTyping }) => {
            set((state) => {
                const newTypingUsers = new Map(state.typingUsers);

                if (!newTypingUsers.has(conversationId)) {
                    newTypingUsers.set(conversationId, new Set());
                }

                const typingSet = newTypingUsers.get(conversationId);

                if (isTyping) {
                    typingSet.add(userId);
                } else {
                    typingSet.delete(userId);
                }

                return { typingUsers: newTypingUsers };
            });
        });

        // Track online/offline users
        socket.on("user_status", ({ userId, isOnline, lastSeen }) => {
            set((state) => {
                const newOnlineUsers = new Map(state.onlineUsers);

                newOnlineUsers.set(userId, {
                    isOnline,
                    lastSeen,
                });

                return { onlineUsers: newOnlineUsers };
            });
        });

        // Request online status for conversation contacts
        const { conversations, currentUser } = get();

        if (conversations?.data?.length > 0 && currentUser?._id) {
            conversations.data.forEach((conv) => {
                const otherUser = conv.participants?.find(
                    (p) => p._id !== currentUser._id
                );

                if (otherUser?._id) {
                    socket.emit("get_user_status", otherUser._id, (status) => {
                        if (!status) return;

                        set((state) => {
                            const newOnlineUsers = new Map(state.onlineUsers);

                            newOnlineUsers.set(otherUser._id, {
                                isOnline: status.isOnline,
                                lastSeen: status.lastSeen,
                            });

                            return { onlineUsers: newOnlineUsers };
                        });
                    });
                }
            });
        }
    },

    setCurrentUser: (user) => set({ currentUser: user }),

    // Fetch conversations
    fetchConversations: async () => {
        set({ loading: true, error: null });

        try {
            const { data } = await axiosInstance.get("/chats/conversations");

            set({
                conversations: data,
                loading: false,
            });

            get().initsocketListners();

            return data;
        } catch (error) {
            set({
                error: error?.response?.data?.message || error?.message,
                loading: false,
            });

            return null;
        }
    },

    // Fetch messages for a conversation
    fetchMessages: async (conversationId) => {
        if (!conversationId) return [];

        set({ loading: true, error: null });

        try {
            const { data } = await axiosInstance.get(
                `/chats/conversations/${conversationId}/messages`
            );

            const messageArray = data?.data || data || [];

            set({
                messages: Array.isArray(messageArray) ? messageArray : [],
                currentConversation: conversationId,
                loading: false,
            });

            get().markMessageAsRead();

            return messageArray;
        } catch (error) {
            set({
                error: error?.response?.data?.message || error?.message,
                loading: false,
            });

            return [];
        }
    },

    // Send a message
    sendMessage: async (formData) => {
        const senderId = formData.get("senderId");
        const receiverId = formData.get("receiverId");
        const media = formData.get("media");
        const content = formData.get("content");
        const messageStatus = formData.get("messageStatus");

        let conversationId = null;

        const conversationState = get().conversations;

        if (conversationState?.data?.length > 0) {
            const conversation = conversationState.data.find((conv) =>
                conv.participants?.some((p) => p._id === senderId) &&
                conv.participants?.some((p) => p._id === receiverId)
            );

            if (conversation) {
                conversationId = conversation._id;
                set({ currentConversation: conversationId });
            }
        }

        // Optimistic message
        const tempId = `temp-${Date.now()}`;

        const optimisticMessage = {
            _id: tempId,
            sender: { _id: senderId },
            receiver: { _id: receiverId },
            conversation: conversationId,
            imageOrVideoUrl:
                media && typeof media !== "string"
                    ? URL.createObjectURL(media)
                    : null,
            content,
            contentType: media
                ? media.type.startsWith("image/")
                    ? "image"
                    : "video"
                : "text",
            createdAt: new Date().toISOString(),
            messageStatus,
            reactions: [],
        };

        set((state) => ({
            messages: [...state.messages, optimisticMessage],
        }));

        try {
            const { data } = await axiosInstance.post(
                "/chats/send-message",
                formData,
                {
                    headers: {
                        "Content-Type": "multipart/form-data",
                    },
                }
            );

            const messageData = data?.data || data;

            set((state) => ({
                messages: state.messages.map((msg) =>
                    msg._id === tempId ? messageData : msg
                ),
            }));

            return messageData;
        } catch (error) {
            console.error("Error sending message:", error);

            set((state) => ({
                messages: state.messages.map((msg) =>
                    msg._id === tempId
                        ? { ...msg, messageStatus: "failed" }
                        : msg
                ),
                error: error?.response?.data?.message || error?.message,
            }));

            throw error;
        }
    },

    // Receive a message
    receiveMessage: (message) => {
        if (!message?._id) return;

        const {
            currentConversation,
            currentUser,
            messages,
        } = get();

        const messageExists = messages.some(
            (msg) => msg._id === message._id
        );

        if (messageExists) return;

        const messageConversationId =
            typeof message.conversation === "object"
                ? message.conversation?._id
                : message.conversation;

        if (messageConversationId === currentConversation) {
            set((state) => ({
                messages: [...state.messages, message],
            }));

            const receiverId =
                message.receiver?._id || message.receiverId?._id ||
                message.receiverId;

            if (receiverId === currentUser?._id) {
                get().markMessageAsRead();
            }
        }

        // Update conversation preview and unread count
        set((state) => ({
            conversations: {
                ...state.conversations,
                data: state.conversations?.data?.map((conv) => {
                    if (conv._id === messageConversationId) {
                        const receiverId =
                            message.receiver?._id ||
                            message.receiverId?._id ||
                            message.receiverId;

                        return {
                            ...conv,
                            lastMessage: message,
                            unreadCount:
                                receiverId === currentUser?._id
                                    ? (conv.unreadCount || 0) + 1
                                    : conv.unreadCount || 0,
                        };
                    }

                    return conv;
                }) || [],
            },
        }));
    },

    // Mark messages as read
    markMessageAsRead: async () => {
        const { messages, currentUser } = get();

        if (!messages.length || !currentUser?._id) return;

        const unreadIds = messages
            .filter(
                (msg) =>
                    msg.messageStatus !== "read" &&
                    msg.receiver?._id === currentUser._id
            )
            .map((msg) => msg._id)
            .filter(Boolean);

        if (unreadIds.length === 0) return;

        try {
            const { data } = await axiosInstance.put(
                "/chats/messages/read",
                {
                    messageId: unreadIds,
                }
            );

            console.log("Messages marked as read:", data);

            set((state) => ({
                messages: state.messages.map((msg) =>
                    unreadIds.includes(msg._id)
                        ? { ...msg, messageStatus: "read" }
                        : msg
                ),
            }));

            const socket = getSocket();

            if (socket) {
                socket.emit("message_read", {
                    messageId: unreadIds,
                });
            }
        } catch (error) {
            console.error("Failed to mark messages as read:", error);
        }
    },

    // Delete message
    deleteMessage: async (messageId) => {
        try {
            await axiosInstance.delete(`/chats/messages/${messageId}`);

            set((state) => ({
                messages: state.messages.filter(
                    (msg) => msg._id !== messageId
                ),
            }));

            return true;
        } catch (error) {
            console.error("Error deleting message:", error);

            set({
                error: error?.response?.data?.message || error?.message,
            });

            return false;
        }
    },

    // Add reaction
    addReaction: async (messageId, emoji) => {
        const socket = getSocket();
        const { currentUser } = get();

        if (socket && currentUser?._id) {
            socket.emit("add_reaction", {
                messageId,
                emoji,
                userId: currentUser._id,
            });
        }
    },

    // Start typing
    startTyping: (receiverId) => {
        const { currentConversation } = get();
        const socket = getSocket();

        if (socket && currentConversation && receiverId) {
            socket.emit("Typing_start", {
                conversationId: currentConversation,
                receiverId,
            });
        }
    },

    // Stop typing
    stopTyping: (receiverId) => {
        const { currentConversation } = get();
        const socket = getSocket();

        if (socket && currentConversation && receiverId) {
            socket.emit("Typing_stop", {
                conversationId: currentConversation,
                receiverId,
            });
        }
    },

    // Check whether a user is typing
    isUserTyping: (userId) => {
        const { typingUsers, currentConversation } = get();

        if (
            !currentConversation ||
            !typingUsers.has(currentConversation) ||
            !userId
        ) {
            return false;
        }

        return typingUsers.get(currentConversation).has(userId);
    },

    // Check online status
    isUserOnline: (userId) => {
        if (!userId) return false;

        const { onlineUsers } = get();

        return onlineUsers.get(userId)?.isOnline || false;
    },

    // Get last seen
    getUserLastSeen: (userId) => {
        if (!userId) return null;

        const { onlineUsers } = get();

        return onlineUsers.get(userId)?.lastSeen || null;
    },

    // Cleanup
    cleanup: () => {
        set({
            conversations: [],
            currentConversation: null,
            messages: [],
            onlineUsers: new Map(),
            typingUsers: new Map(),
        });
    },
}));
*/


import { create } from "zustand";
import { getSocket } from "../services/chat.Service";
import axiosInstance from "../services/url.sevice";

export const useChatStore = create((set, get) => ({
    conversations: [],
    currentConversations: null,
    currentUser: null,
    messages: [],
    loading: false,
    error: null,
    onlineUsers: new Map(),
    typingUsers: new Map(),

    // Socket event listeners setup
    initializeSocketListners: () => {
        const socket = getSocket();
        if (!socket) return;

        // Remove existing listeners to prevent duplicates
        socket.off("receive_message");
        socket.off("user_typing");
        socket.off("user_status");
        socket.off("message_send");
        socket.off("message_error");
        socket.off("message_deleted");
        socket.off("message_status_update");
        socket.off("reaction_update");

        // Listen for incoming messages
        socket.on("receive_message", (message) => {
            get().receiveMessage(message);
        });

        // Confirm message delivery
        socket.on("message_send", (message) => {
            set((state) => ({
                messages: state.messages.map((msg) =>
                    msg._id === message._id ? { ...msg, ...message } : msg
                )
            }));
        });

        // Update message status
        socket.on("message_status_update", ({ messageId, messageStatus }) => {
            set((state) => ({
                messages: state.messages.map((msg) =>
                    msg._id === messageId ? { ...msg, messageStatus } : msg
                )
            }));
        });

        // Handle reactions
        socket.on("reaction_update", ({ messageId, reactions }) => {
            set((state) => ({
                messages: state.messages.map((msg) =>
                    msg._id === messageId ? { ...msg, reactions } : msg
                )
            }));
        });

        // Remove deleted message from local state
        socket.on("message_deleted", ({ deletedMessageId }) => {
            set((state) => ({
                messages: state.messages.filter(
                    (msg) => msg._id !== deletedMessageId
                )
            }));
        });

        // Handle message sending errors
        socket.on("message_error", (error) => {
            console.error("Message error:", error);
        });

        // Listen for typing users
        socket.on("user_typing", ({ userId, conversationId, isTyping }) => {
            set((state) => {
                const newTypingUsers = new Map(state.typingUsers);

                if (!newTypingUsers.has(conversationId)) {
                    newTypingUsers.set(conversationId, new Set());
                }

                const typingSet = newTypingUsers.get(conversationId);

                if (isTyping) {
                    typingSet.add(userId);
                } else {
                    typingSet.delete(userId);
                }

                return { typingUsers: newTypingUsers };
            });
        });

        // Track online and offline users
        socket.on("user_status", ({ userId, isOnline, lastSeen }) => {
            set((state) => {
                const newOnlineUsers = new Map(state.onlineUsers);

                newOnlineUsers.set(userId, { isOnline, lastSeen });

                return { onlineUsers: newOnlineUsers };
            });
        });

        // Check online status of conversation participants
        const { conversations, currentUser } = get();

        if (conversations.length > 0 && currentUser?._id) {
            conversations.forEach((conv) => {
                const otherUser = conv.participants?.find(
                    (p) => String(p?._id || p) !== String(currentUser._id)
                );

                if (otherUser?._id) {
                    socket.emit("get_user_status", otherUser._id, (status) => {
                        if (!status) return;

                        set((state) => {
                            const newOnlineUsers = new Map(state.onlineUsers);

                            newOnlineUsers.set(otherUser._id, {
                                isOnline: status.isOnline,
                                lastSeen: status.lastSeen
                            });

                            return { onlineUsers: newOnlineUsers };
                        });
                    });
                }
            });
        }
    },

    setCurrentUser: (user) => set({ currentUser: user }),

    // Fetch conversations
    fetchConversations: async () => {
        set({ loading: true, error: null });

        try {
            const { data } = await axiosInstance.get("/chats/conversations");

            const conversationList = Array.isArray(data)
                ? data
                : data?.data || [];

            set({
                conversations: conversationList,
                loading: false
            });

            get().initializeSocketListners();

            return conversationList;
        } catch (error) {
            set({
                error: error?.response?.data?.message || error?.message,
                loading: false
            });

            return null;
        }
    },

    // Fetch messages for a conversation
    fetchMessages: async (conversationId) => {
        if (!conversationId) return;

        set({ loading: true, error: null });

        try {
            const { data } = await axiosInstance.get(
                `/chats/conversations/${conversationId}/messages`
            );

            const messageArray = Array.isArray(data)
                ? data
                : data?.data || [];

            set({
                messages: messageArray,
                currentConversations: conversationId,
                loading: false
            });

            // Mark unread messages as read
            get().markMessagesAsRead();

            return messageArray;
        } catch (error) {
            set({
                error: error?.response?.data?.message || error?.message,
                loading: false
            });

            return [];
        }
    },

    // Send message in real time
    sendMessage: async (formData) => {
        const senderId = formData.get("sender_Id");
        const receiverId = formData.get("receiver_Id");
        const media = formData.get("media");
        const content = formData.get("content");
        const messageStatus = formData.get("messageStatus");

        const conversations = get().conversations;

        let conversationId = null;

        if (conversations.length > 0) {
            const conversation = conversations.find((conv) =>
                conv.participants?.some(
                    (p) => String(p?._id || p) === String(senderId)
                ) &&
                conv.participants?.some(
                    (p) => String(p?._id || p) === String(receiverId)
                )
            );

            if (conversation) {
                conversationId = conversation._id;

                set({ currentConversations: conversationId });
            }
        }

        // Temporary message before actual response
        const tempId = `temp-${Date.now()}`;

        const optimisticMessage = {
            _id: tempId,
            sender: { _id: senderId },
            receiver: { _id: receiverId },
            conversation: conversationId,
            imageOrVideoUrl:
                media && typeof media !== "string"
                    ? URL.createObjectURL(media)
                    : null,
            content: content,
            contentType: media
                ? media.type.startsWith("image")
                    ? "image"
                    : "video"
                : "text",
            createdAt: new Date().toISOString(),
            messageStatus
        };

        set((state) => ({
            messages: [...state.messages, optimisticMessage]
        }));

        try {
            const { data } = await axiosInstance.post(
                "/chats/send-message",
                formData,
                {
                    headers: {
                        "Content-Type": "multipart/form-data"
                    }
                }
            );

            const messageData = data.data || data;

            // Replace optimistic message with actual message
            set((state) => ({
                messages: state.messages.map((msg) =>
                    msg._id === tempId ? messageData : msg
                )
            }));

            if (optimisticMessage.imageOrVideoUrl) {
                URL.revokeObjectURL(optimisticMessage.imageOrVideoUrl);
            }

            return messageData;
        } catch (error) {
            console.error("Error sending message:", error);

            set((state) => ({
                messages: state.messages.map((msg) =>
                    msg._id === tempId
                        ? { ...msg, messageStatus: "failed" }
                        : msg
                ),
                error: error?.response?.data?.message || error?.message
            }));

            throw error;
        }
    },

    // Receive incoming message
    receiveMessage: (message) => {
        if (!message) return;

        const { currentConversations, currentUser, messages } = get();

        // Prevent duplicate messages
        const messageExists = messages.some(
            (msg) => msg._id === message._id
        );

        if (messageExists) return;

        const conversationId =
            typeof message.conversation === "object"
                ? message.conversation?._id
                : message.conversation;

        if (String(conversationId) === String(currentConversations)) {
            set((state) => ({
                messages: [...state.messages, message]
            }));

            // Automatically mark received messages as read
            if (
                String(message.receiverr?._id) === String(currentUser?._id)
            ) {
                get().markMessagesAsRead();
            }
        }

        // Update conversation preview and unread count
        set((state) => ({
            conversations: state.conversations.map((conv) => {
                if (String(conv._id) === String(conversationId)) {
                    return {
                        ...conv,
                        lastMessage: message,
                        unreadCount:
                            String(message.receiverr?._id) ===
                            String(currentUser?._id)
                                ? (conv.unreadCount || 0) + 1
                                : conv.unreadCount || 0
                    };
                }

                return conv;
            })
        }));
    },

    // Mark messages as read
    markMessagesAsRead: async () => {
        const { messages, currentUser } = get();

        if (!messages.length || !currentUser) return;

        const unreadIds = messages
            .filter(
                (msg) =>
                    msg.messageStatus !== "read" &&
                    String(msg.receiverr?._id) === String(currentUser._id)
            )
            .map((msg) => msg._id)
            .filter(Boolean);

        if (unreadIds.length === 0) return;

        try {
            const { data } = await axiosInstance.put(
                "/chats/messages/read",
                {
                    messageIds: unreadIds
                }
            );

            set((state) => ({
                messages: state.messages.map((msg) =>
                    unreadIds.includes(msg._id)
                        ? { ...msg, messageStatus: "read" }
                        : msg
                )
            }));

            console.log("Messages marked as read:", data);

            const socket = getSocket();

            if (socket) {
                socket.emit("message_read", {
                    messageIds: unreadIds,
                    senderId: messages[0]?.sender?._id
                });
            }
        } catch (error) {
            console.error("Failed to mark messages as read:", error);
        }
    },

    // Delete message
    deleteMessage: async (messageId) => {
        try {
            await axiosInstance.delete(`/chats/messages/${messageId}`);

            set((state) => ({
                messages: state.messages.filter(
                    (msg) => msg?._id !== messageId
                )
            }));

            return true;
        } catch (error) {
            console.log("Error deleting message:", error);

            set({
                error: error?.response?.data?.message || error?.message
            });

            return false;
        }
    },

    // Add reactions
    adddReactions: async (messageId, emoji) => {
        const socket = getSocket();
        const { currentUser } = get();

        if (socket && currentUser) {
            socket.emit("add_reaction", {
                messageId,
                emoji,
                userId: currentUser._id
            });
        }
    },

    // Start typing
    startTyping: (receiverId) => {
        const { currentConversations } = get();
        const socket = getSocket();

        if (socket && currentConversations && receiverId) {
            socket.emit("typing_start", {
                conversationId: currentConversations,
                receiverId
            });
        }
    },

    // Stop typing
    stopTyping: (receiverId) => {
        const { currentConversations } = get();
        const socket = getSocket();

        if (socket && currentConversations && receiverId) {
            socket.emit("typing_stop", {
                conversationId: currentConversations,
                receiverId
            });
        }
    },

    // Check if user is typing
    isUserTyping: (userId) => {
        const { typingUsers, currentConversations } = get();

        if (
            !currentConversations ||
            !typingUsers.has(currentConversations) ||
            !userId
        ) {
            return false;
        }

        return typingUsers.get(currentConversations).has(userId);
    },

    // Check if user is online
    isUserOnline: (userId) => {
        if (!userId) return false;

        const { onlineUsers } = get();

        return onlineUsers.get(userId)?.isOnline || false;
    },

    // Get user's last seen
    getUserLastSeen: (userId) => {
        if (!userId) return null;

        const { onlineUsers } = get();

        return onlineUsers.get(userId)?.lastSeen || null;
    },

    // Cleanup
    cleanup: () => {
        set({
            conversations: [],
            currentConversations: null,
            messages: [],
            onlineUsers: new Map(),
            typingUsers: new Map()
        });
    }
}));
