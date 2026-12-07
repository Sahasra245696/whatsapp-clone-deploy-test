/*
import React, { useEffect, useRef, useState } from "react";
import useUserStore from "../../store/useUserStore";
import useThemeStore from "../../store/themeStore";
import { useChatStore } from "../../store/chatStore";
import { isToday, isYesterday, format } from "date-fns";
import whatsappImage from "../../images/whatsapp_image.png";

import {
    FaArrowLeft,
    FaEllipsisV,
    FaFile,
    FaImage,
    FaPaperclip,
    FaPaperPlane,
    FaSmile,
    FaLock,
    FaVideo,
    FaTimes,
} from "react-icons/fa";

import MessageBubble from "./MessageBubble";
import EmojiPicker from "emoji-picker-react";

const isValidate = (date) => {
    return date instanceof Date && !isNaN(date.getTime());
};

const ChatWindow = ({
    selectedContact,
    setSelectedContact,
    isMobile,
}) => {
    const [message, setMessage] = useState("");
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [showFileMenu, setShowFileMenu] = useState(false);
    const [filePreview, setFilePreview] = useState(null);
    const [selectedFile, setSelectedFile] = useState(null);

    const typingTimeoutRef = useRef(null);
    const messageEndRef = useRef(null);
    const emojiPickerRef = useRef(null);
    const fileInputRef = useRef(null);

    const { theme } = useThemeStore();
    const { user } = useUserStore();

    const {
        messages,
        loading,
        sendMessage,
        fetchMessages,
        fetchConversations,
        conversations,
        currentConversation,
        isUserTyping,
        startTyping,
        stopTyping,
        getUserLastSeen,
        isUserOnline,
        deleteMessage,
        addReaction,
    } = useChatStore();

    const online = isUserOnline(selectedContact?._id);
    const lastSeen = getUserLastSeen(selectedContact?._id);
    const isTyping = isUserTyping(selectedContact?._id);

    // Find and load the selected contact's conversation
    useEffect(() => {
        if (!selectedContact?._id || !conversations?.data?.length) {
            return;
        }

        const conversation = conversations.data.find((conv) =>
            conv.participants?.some(
                (participant) => participant._id === selectedContact._id
            )
        );

        if (conversation?._id) {
            fetchMessages(conversation._id);
        }
    }, [selectedContact, conversations, fetchMessages]);

    // Load conversations
    useEffect(() => {
        fetchConversations();
    }, [fetchConversations]);

    // Scroll to the latest message
    const scrollToBottom = () => {
        messageEndRef.current?.scrollIntoView({
            behavior: "smooth",
        });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    // Typing indicator
    useEffect(() => {
        if (message && selectedContact?._id) {
            startTyping(selectedContact._id);

            if (typingTimeoutRef.current) {
                clearTimeout(typingTimeoutRef.current);
            }

            typingTimeoutRef.current = setTimeout(() => {
                stopTyping(selectedContact._id);
            }, 2000);
        } else if (selectedContact?._id) {
            stopTyping(selectedContact._id);
        }

        return () => {
            if (typingTimeoutRef.current) {
                clearTimeout(typingTimeoutRef.current);
            }
        };
    }, [message, selectedContact, startTyping, stopTyping]);

    // Select an uploaded file
    const handleFileChange = (e) => {
        const file = e.target.files[0];

        if (file) {
            setSelectedFile(file);
            setShowFileMenu(false);

            if (file.type.startsWith("image/")) {
                setFilePreview(URL.createObjectURL(file));
            } else {
                setFilePreview(null);
            }
        }
    };

    // Send a message
    const handleSenddMessage = async () => {
        if (!selectedContact || !user?._id) return;

        if (!message.trim() && !selectedFile) return;

        const formData = new FormData();

        formData.append("senderId", user._id);
        formData.append("receiverId", selectedContact._id);

        const status = online ? "delivered" : "send";

        formData.append("messageStatus", status);

        if (message.trim()) {
            formData.append("content", message.trim());
        }

        if (selectedFile) {
            formData.append(
                "media",
                selectedFile,
                selectedFile.name
            );
        }

        try {
            await sendMessage(formData);

            setMessage("");
            setFilePreview(null);
            setSelectedFile(null);
            setShowFileMenu(false);

            if (fileInputRef.current) {
                fileInputRef.current.value = "";
            }
        } catch (error) {
            console.error("Failed to send message:", error);
        }
    };

    // Render date separator
    const renderDateSeperator = (date) => {
        if (!isValidate(date)) return null;

        let dateString;

        if (isToday(date)) {
            dateString = "Today";
        } else if (isYesterday(date)) {
            dateString = "Yesterday";
        } else {
            dateString = format(date, "EEEE, MMMM d");
        }

        return (
            <div className="flex justify-center my-4">
                <span
                    className={`px-4 py-2 rounded-full text-sm ${
                        theme === "dark"
                            ? "bg-gray-700 text-gray-300"
                            : "bg-gray-200 text-gray-600"
                    }`}
                >
                    {dateString}
                </span>
            </div>
        );
    };

    // Group messages by date
    const groupedMessages = Array.isArray(messages)
        ? messages.reduce((acc, msg) => {
              if (!msg.createdAt) return acc;

              const date = new Date(msg.createdAt);

              if (isValidate(date)) {
                  const dateString = format(date, "yyyy-MM-dd");

                  if (!acc[dateString]) {
                      acc[dateString] = [];
                  }

                  acc[dateString].push(msg);
              }

              return acc;
          }, {})
        : {};

    // Handle reactions
    const handleReaction = (messageId, emoji) => {
        addReaction(messageId, emoji);
    };

    if (!selectedContact) {
        return (
            <div className="flex-1 flex flex-col items-center justify-center mx-auto h-screen text-center">
                <div className="max-w-md">
                    <img
                        src={whatsappImage}
                        alt="chat-app"
                        className="w-full h-auto"
                    />

                    <h2
                        className={`text-3xl font-semibold mb-4 ${
                            theme === "dark"
                                ? "text-white"
                                : "text-black"
                        }`}
                    >
                        Select a Conversation to start chatting
                    </h2>

                    <p
                        className={`${
                            theme === "dark"
                                ? "text-gray-400"
                                : "text-gray-600"
                        } mb-6`}
                    >
                        Choose a contact from the list on the left to begin
                        messaging.
                    </p>

                    <p
                        className={`${
                            theme === "dark"
                                ? "text-gray-400"
                                : "text-gray-600"
                        } text-sm mt-8 flex items-center justify-center gap-2`}
                    >
                        <FaLock className="h-4 w-4" />
                        Your personal messages are end-to-end encrypted.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="flex-1 h-screen w-full flex flex-col">
          
            <div
                className={`p-4 ${
                    theme === "dark"
                        ? "bg-[#303430] text-white"
                        : "bg-[rgb(239,242,245)] text-gray-600"
                } flex items-center`}
            >
                <button
                    className="mr-2 focus:outline-none"
                    onClick={() => setSelectedContact(null)}
                >
                    <FaArrowLeft className="h-6 w-6" />
                </button>

                <img
                    src={selectedContact?.profilePicture}
                    alt={selectedContact?.username}
                    className="w-10 h-10 rounded-full"
                />

                <div className="ml-3 flex-grow">
                    <h2 className="font-semibold text-start">
                        {selectedContact?.username}
                    </h2>

                    {isTyping ? (
                        <div>Typing...</div>
                    ) : (
                        <p
                            className={`text-sm ${
                                theme === "dark"
                                    ? "text-gray-400"
                                    : "text-gray-500"
                            }`}
                        >
                            {online
                                ? "Online"
                                : lastSeen
                                ? `Last seen ${format(
                                      new Date(lastSeen),
                                      "HH:mm"
                                  )}`
                                : "Offline"}
                        </p>
                    )}
                </div>

                <div className="flex items-center space-x-4">
                    <button className="focus:outline-none">
                        <FaVideo className="h-5 w-5" />
                    </button>

                    <button className="focus:outline-none">
                        <FaEllipsisV className="h-5 w-5" />
                    </button>
                </div>
            </div>

            
            <div
                className={`flex-1 p-4 overflow-y-auto ${
                    theme === "dark"
                        ? "bg-[#191a1a]"
                        : "bg-[rgb(241,236,229)]"
                }`}
            >
                {loading && messages.length === 0 && (
                    <p className="text-center text-gray-500">
                        Loading messages...
                    </p>
                )}

                {Object.entries(groupedMessages).map(([date, msgs]) => (
                    <React.Fragment key={date}>
                        {renderDateSeperator(
                            new Date(`${date}T12:00:00`)
                        )}

                        {msgs.map((msg) => (
                            <MessageBubble
                                key={msg._id}
                                message={msg}
                                theme={theme}
                                currentUser={user}
                                onReact={handleReaction}
                                deleteMessage={deleteMessage}
                            />
                        ))}
                    </React.Fragment>
                ))}

                <div ref={messageEndRef} />
            </div>

          
            {filePreview && (
                <div className="relative p-2">
                    <img
                        src={filePreview}
                        alt="file-preview"
                        className="w-80 object-cover rounded shadow-lg mx-auto"
                    />

                    <button
                        onClick={() => {
                            setSelectedFile(null);
                            setFilePreview(null);

                            if (fileInputRef.current) {
                                fileInputRef.current.value = "";
                            }
                        }}
                        className="absolute top-1 right-1 bg-red-500 hover:bg-red-600 text-white rounded-full p-1"
                    >
                        <FaTimes className="h-4 w-4" />
                    </button>
                </div>
            )}

            
            <div
                className={`p-4 ${
                    theme === "dark" ? "bg-[#303430]" : "bg-white"
                } flex items-center space-x-2 relative`}
            >
                <button
                    className="focus:outline-none"
                    onClick={() =>
                        setShowEmojiPicker((prev) => !prev)
                    }
                >
                    <FaSmile
                        className={`h-6 w-6 ${
                            theme === "dark"
                                ? "text-gray-400"
                                : "text-gray-500"
                        }`}
                    />
                </button>

                {showEmojiPicker && (
                    <div
                        ref={emojiPickerRef}
                        className="absolute left-0 bottom-16 z-50"
                    >
                        <EmojiPicker
                            onEmojiClick={(emojiObject) => {
                                setMessage(
                                    (prev) => prev + emojiObject.emoji
                                );
                                setShowEmojiPicker(false);
                            }}
                            theme={
                                theme === "dark" ? "dark" : "light"
                            }
                        />
                    </div>
                )}

              
                <div className="relative">
                    <button
                        className="focus:outline-none"
                        onClick={() =>
                            setShowFileMenu((prev) => !prev)
                        }
                    >
                        <FaPaperclip
                            className={`h-6 w-6 ${
                                theme === "dark"
                                    ? "text-gray-400"
                                    : "text-gray-500"
                            }`}
                        />
                    </button>

                    {showFileMenu && (
                        <div
                            className={`absolute bottom-full left-0 mb-2 ${
                                theme === "dark"
                                    ? "bg-gray-700"
                                    : "bg-white"
                            } rounded-lg shadow-lg`}
                        >
                            <input
                                type="file"
                                ref={fileInputRef}
                                onChange={handleFileChange}
                                accept="image/*,video/*"
                                className="hidden"
                            />

                            <button
                                onClick={() =>
                                    fileInputRef.current?.click()
                                }
                                className={`flex items-center px-4 py-2 w-full transition-colors ${
                                    theme === "dark"
                                        ? "hover:bg-gray-500"
                                        : "hover:bg-gray-100"
                                }`}
                            >
                                <FaImage className="mr-2" />
                                Image or Video
                            </button>

                            <button
                                onClick={() =>
                                    fileInputRef.current?.click()
                                }
                                className={`flex items-center px-4 py-2 w-full transition-colors ${
                                    theme === "dark"
                                        ? "hover:bg-gray-500"
                                        : "hover:bg-gray-100"
                                }`}
                            >
                                <FaFile className="mr-2" />
                                Documents
                            </button>
                        </div>
                    )}
                </div>

                <input
                    type="text"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === "Enter") {
                            handleSenddMessage();
                        }
                    }}
                    placeholder="Type a message"
                    className={`flex-grow px-4 py-2 border rounded-full focus:outline-none focus:ring-2 focus:ring-green-500 ${
                        theme === "dark"
                            ? "bg-gray-700 text-white border-gray-600"
                            : "bg-white text-black border-gray-300"
                    }`}
                />

                <button
                    onClick={handleSenddMessage}
                    className="focus:outline-none"
                >
                    <FaPaperPlane className="h-6 w-6 text-green-500" />
                </button>
            </div>
        </div>
    );
};

export default ChatWindow;
*/

import React, { useEffect, useRef, useState } from "react";
import { getSocket } from "../../services/chat.Service";
import VideoCallManager from "../VideoCall/videoCallManager";

import useUserStore from "../../store/useUserStore";
import { useChatStore } from "../../store/chatStore";
import { isToday, isYesterday, format } from "date-fns";
import useThemeStore from "../../store/themeStore";
import whatsappImage from "../../images/whatsapp_image.png";

import {
    FaArrowLeft,
    FaEllipsisV,
    FaLock,
    FaVideo,
    FaSmile,
    FaTimes,
    FaPaperclip,
    FaImage,
    FaFile,
    FaPaperPlane
} from "react-icons/fa";

import MessageBubble from "./MessageBubble";
import EmojiPicker from "emoji-picker-react";
import useVideoCallStore from "../../store/videoCallStore";

// Check whether a date is valid
const isValidDate = (date) => {
    return date instanceof Date && !isNaN(date.getTime());
};

// Safely format last seen
const formatLastSeen = (lastSeen) => {
    if (!lastSeen) return "Offline";

    const date = new Date(lastSeen);

    if (!isValidDate(date)) return "Offline";

    return `Last seen ${format(date, "HH:mm")}`;
};

const ChatWindow = ({ selectedContact, setSelectedContact }) => {

    const [message, setMessage] = useState("");
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [showFileMenu, setShowFileMenu] = useState(false);
    const [filePreview, setFilePreview] = useState(null);
    const [selectedFile, setSelectedFile] = useState(null);

    const typingTimeoutRef = useRef(null);
    const messageEndRef = useRef(null);
    const emojiPickerRef = useRef(null);
    const fileInputRef = useRef(null);

    const { theme } = useThemeStore();
    const { user } = useUserStore();

    // Get existing socket connection
    const socketData = getSocket();
    const socket = socketData?.socket || socketData;

    const {
        messages,
        sendMessage,
        fetchMessages,
        fetchConversations,
        conversations,
        isUserTyping,
        startTyping,
        stopTyping,
        getUserLastSeen,
        isUserOnline,
        deleteMessage,
        adddReactions
    } = useChatStore();

    // User online status
    const online = isUserOnline(selectedContact?._id);
    const lastSeen = getUserLastSeen(selectedContact?._id);
    const isTyping = isUserTyping(selectedContact?._id);

    // Fetch conversations
    useEffect(() => {
        fetchConversations();
    }, [fetchConversations]);

    // Fetch messages for selected conversation
    useEffect(() => {

        const conversationList = Array.isArray(conversations)
            ? conversations
            : conversations?.data || [];

        if (!selectedContact?._id || conversationList.length === 0) {
            return;
        }

        const conversation = conversationList.find((conv) =>
            conv.participants?.some((participant) =>
                String(participant?._id || participant) ===
                String(selectedContact._id)
            )
        );

        if (conversation?._id) {
            fetchMessages(conversation._id);
        }

    }, [selectedContact, conversations, fetchMessages]);

    // Scroll to bottom when messages change
    const scrollToBottom = () => {
        messageEndRef.current?.scrollIntoView({
            behavior: "auto"
        });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    // Typing indicator
    useEffect(() => {

        if (message.trim() && selectedContact?._id) {

            startTyping(selectedContact._id);

            if (typingTimeoutRef.current) {
                clearTimeout(typingTimeoutRef.current);
            }

            typingTimeoutRef.current = setTimeout(() => {
                stopTyping(selectedContact._id);
            }, 2000);
        }

        return () => {
            if (typingTimeoutRef.current) {
                clearTimeout(typingTimeoutRef.current);
            }
        };

    }, [message, selectedContact, startTyping, stopTyping]);

    // Clean up file preview URL
    useEffect(() => {
        return () => {
            if (filePreview) {
                URL.revokeObjectURL(filePreview);
            }
        };
    }, [filePreview]);

    // Handle file selection
    const handleFileChange = (e) => {

        const file = e.target.files?.[0];

        if (file) {

            setSelectedFile(file);
            setShowFileMenu(false);

            if (
                file.type.startsWith("image/") ||
                file.type.startsWith("video/")
            ) {
                setFilePreview(URL.createObjectURL(file));
            } else {
                setFilePreview(null);
            }
        }

        e.target.value = "";
    };

    // Remove selected file
    const handleRemoveFile = () => {
        setSelectedFile(null);
        setFilePreview(null);
    };

    // Send message
    const handleSendMessage = async () => {

        if (!selectedContact?._id || !user?._id) return;

        if (!message.trim() && !selectedFile) return;

        try {

            const formData = new FormData();

            formData.append("sender_Id", user._id);
            formData.append("receiver_Id", selectedContact._id);

            const status = online ? "delivered" : "send";

            formData.append("messageStatus", status);

            if (message.trim()) {
                formData.append("content", message.trim());
            }

            if (selectedFile) {
                formData.append(
                    "media",
                    selectedFile,
                    selectedFile.name
                );
            }

            await sendMessage(formData);

            setMessage("");
            setFilePreview(null);
            setSelectedFile(null);
            setShowFileMenu(false);
            setShowEmojiPicker(false);

        } catch (error) {
            console.error("Failed to send message:", error);
        }
    };

    // Render date separator
    const renderDateSeparator = (date) => {

        if (!isValidDate(date)) {
            return null;
        }

        let dateString;

        if (isToday(date)) {
            dateString = "Today";
        } else if (isYesterday(date)) {
            dateString = "Yesterday";
        } else {
            dateString = format(date, "EEEE, MMMM d");
        }

        return (
            <div className="flex justify-center my-4">
                <span
                    className={`px-4 py-2 rounded-full text-sm ${
                        theme === "dark"
                            ? "bg-gray-700 text-gray-300"
                            : "bg-gray-200 text-gray-600"
                    }`}
                >
                    {dateString}
                </span>
            </div>
        );
    };

    // Group messages by date
    const groupedMessages = Array.isArray(messages)
        ? messages.reduce((acc, msg) => {

            if (!msg.createdAt) return acc;

            const date = new Date(msg.createdAt);

            if (isValidDate(date)) {

                const dateString = format(date, "yyyy-MM-dd");

                if (!acc[dateString]) {
                    acc[dateString] = [];
                }

                acc[dateString].push(msg);

            } else {
                console.error("Invalid date for message:", msg);
            }

            return acc;

        }, {})
        : {};

    // Handle message reactions
    const handleReaction = (messageId, emoji) => {
        adddReactions(messageId, emoji);
    };

    // Handle video call
    const handleVideoCall = () => {

        if (selectedContact && online) {

            const { initiateCall } = useVideoCallStore.getState();

            if (typeof initiateCall !== "function") {
                console.error("Video call manager is not initialized");
                return;
            }

            const avatar = selectedContact?.profilePicture;

            initiateCall(
                selectedContact._id,
                selectedContact.username,
                avatar,
                "video"
            );

        } else {
            alert("User is offline. Cannot connect the call.");
        }
    };

    // No contact selected
    if (!selectedContact) {

        return (
            <>
                <div className="flex-1 flex flex-col items-center justify-center mx-auto h-screen text-center">

                    <div className="max-w-md">

                        <img
                            src={whatsappImage}
                            alt="WhatsApp"
                            className="w-full h-auto"
                        />

                        <h2
                            className={`text-3xl font-semibold mb-4 ${
                                theme === "dark"
                                    ? "text-white"
                                    : "text-black"
                            }`}
                        >
                            Select a contact to start conversation
                        </h2>

                        <p
                            className={`${
                                theme === "dark"
                                    ? "text-gray-400"
                                    : "text-gray-600"
                            } mb-6`}
                        >
                            Choose a contact from the list on the left side
                            to begin messaging
                        </p>

                        <p
                            className={`${
                                theme === "dark"
                                    ? "text-gray-400"
                                    : "text-gray-600"
                            } text-sm mt-8 flex items-center justify-center gap-2`}
                        >
                            <FaLock className="h-4 w-4" />
                            Your personal messages are end-to-end encrypted
                        </p>

                    </div>

                </div>

                <VideoCallManager socket={socket} />
            </>
        );
    }

    return (
        <>
            <div className="flex-1 h-screen w-full flex flex-col">

                {/* Chat Header */}
                <div
                    className={`p-4 ${
                        theme === "dark"
                            ? "bg-[#303430] text-white"
                            : "bg-[rgb(239,242,245)] text-gray-600"
                    } flex items-center`}
                >

                    <button
                        className="mr-2 focus:outline-none"
                        onClick={() => setSelectedContact(null)}
                    >
                        <FaArrowLeft className="h-6 w-6" />
                    </button>

                    <img
                        src={selectedContact?.profilePicture || undefined}
                        alt={selectedContact?.username || "Profile"}
                        className="w-10 h-10 rounded-full"
                    />

                    <div className="ml-3 flex-grow">

                        <h2 className="font-semibold text-start">
                            {selectedContact?.username}
                        </h2>

                        {isTyping ? (
                            <div>Typing...</div>
                        ) : (
                            <p
                                className={`text-sm ${
                                    theme === "dark"
                                        ? "text-gray-400"
                                        : "text-gray-500"
                                }`}
                            >
                                {online ? "Online" : formatLastSeen(lastSeen)}
                            </p>
                        )}

                    </div>

                    <div className="flex items-center space-x-4">

                        <button
                            className="focus:outline-none"
                            onClick={handleVideoCall}
                            title={
                                online
                                    ? "Start video call"
                                    : "User is offline"
                            }
                        >
                            <FaVideo className="h-5 w-5 text-green-500 hover:text-green-600" />
                        </button>

                        <button className="focus:outline-none">
                            <FaEllipsisV className="h-5 w-5" />
                        </button>

                    </div>

                </div>

                {/* Messages Area */}
                <div
                    className={`flex-1 p-4 overflow-y-auto ${
                        theme === "dark"
                            ? "bg-[#191a1a]"
                            : "bg-[rgb(241,236,229)]"
                    }`}
                >

                    {Object.entries(groupedMessages).map(([date, msgs]) => (

                        <React.Fragment key={date}>

                            {renderDateSeparator(new Date(`${date}T00:00:00`))}

                            {msgs.map((msg) => (

                                <MessageBubble
                                    key={msg._id || msg.tempId}
                                    message={msg}
                                    theme={theme}
                                    currentUser={user}
                                    onReact={handleReaction}
                                    deleteMessage={deleteMessage}
                                />

                            ))}

                        </React.Fragment>

                    ))}

                    <div ref={messageEndRef} />

                </div>

                {/* File Preview */}
                {selectedFile && (

                    <div className="relative p-2">

                        {filePreview ? (

                            selectedFile.type.startsWith("video/") ? (

                                <video
                                    src={filePreview}
                                    controls
                                    className="w-80 object-cover rounded shadow-lg mx-auto"
                                />

                            ) : (

                                <img
                                    src={filePreview}
                                    alt="File preview"
                                    className="w-80 object-cover rounded shadow-lg mx-auto"
                                />

                            )

                        ) : (

                            <div className="flex items-center justify-center gap-2">
                                <FaFile />
                                <span>{selectedFile.name}</span>
                            </div>

                        )}

                        <button
                            onClick={handleRemoveFile}
                            className="absolute top-1 right-1 bg-red-500 hover:bg-red-600 text-white rounded-full p-1"
                            title="Remove file"
                        >
                            <FaTimes className="h-4 w-4" />
                        </button>

                    </div>

                )}

                {/* Message Input */}
                <div
                    className={`p-4 ${
                        theme === "dark"
                            ? "bg-[#303430]"
                            : "bg-white"
                    } flex items-center space-x-2 relative`}
                >

                    {/* Emoji Button */}
                    <button
                        className="focus:outline-none"
                        onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                    >
                        <FaSmile
                            className={`h-6 w-6 ${
                                theme === "dark"
                                    ? "text-gray-400"
                                    : "text-gray-500"
                            }`}
                        />
                    </button>

                    {/* Emoji Picker */}
                    {showEmojiPicker && (

                        <div
                            ref={emojiPickerRef}
                            className="absolute left-0 bottom-16 z-50"
                        >
                            <EmojiPicker
                                onEmojiClick={(emojiObject) => {
                                    setMessage(
                                        (prev) => prev + emojiObject.emoji
                                    );
                                    setShowEmojiPicker(false);
                                }}
                                theme={theme === "dark" ? "dark" : "light"}
                            />
                        </div>

                    )}

                    {/* File Menu */}
                    <div className="relative">

                        <button
                            className="focus:outline-none"
                            onClick={() => setShowFileMenu(!showFileMenu)}
                        >
                            <FaPaperclip
                                className={`h-6 w-6 ${
                                    theme === "dark"
                                        ? "text-gray-400"
                                        : "text-gray-500"
                                }`}
                            />
                        </button>

                        {/* Hidden File Input */}
                        <input
                            type="file"
                            ref={fileInputRef}
                            onChange={handleFileChange}
                            accept="image/*,video/*,.pdf,.doc,.docx,.txt,.xls,.xlsx,.ppt,.pptx"
                            className="hidden"
                        />

                        {showFileMenu && (

                            <div
                                className={`absolute bottom-full left-0 mb-2 ${
                                    theme === "dark"
                                        ? "bg-gray-700"
                                        : "bg-white"
                                } rounded-lg shadow-lg`}
                            >

                                <button
                                    onClick={() => fileInputRef.current?.click()}
                                    className={`flex items-center px-4 py-2 w-full transition-colors ${
                                        theme === "dark"
                                            ? "hover:bg-gray-500"
                                            : "hover:bg-gray-100"
                                    }`}
                                >
                                    <FaImage className="mr-2" />
                                    Image/video
                                </button>

                                <button
                                    onClick={() => fileInputRef.current?.click()}
                                    className={`flex items-center px-4 py-2 w-full transition-colors ${
                                        theme === "dark"
                                            ? "hover:bg-gray-500"
                                            : "hover:bg-gray-100"
                                    }`}
                                >
                                    <FaFile className="mr-2" />
                                    Documents
                                </button>

                            </div>

                        )}

                    </div>

                    {/* Text Input */}
                    <input
                        type="text"
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === "Enter" && !e.shiftKey) {
                                e.preventDefault();
                                handleSendMessage();
                            }
                        }}
                        placeholder="Type a message"
                        className={`flex-grow px-4 py-2 border rounded-full focus:outline-none focus:ring-2 focus:ring-green-500 ${
                            theme === "dark"
                                ? "bg-gray-700 text-white border-gray-600"
                                : "bg-white text-black border-gray-300"
                        }`}
                    />

                    {/* Send Button */}
                    <button
                        onClick={handleSendMessage}
                        className="focus:outline-none"
                        title="Send message"
                    >
                        <FaPaperPlane className="h-6 w-6 text-green-500" />
                    </button>

                </div>

            </div>

            {/* Video Call Manager */}
            <VideoCallManager socket={socket} />

        </>
    );
};

export default ChatWindow;
