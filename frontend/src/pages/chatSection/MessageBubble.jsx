/*
import React, { useState, useRef } from "react";
import { FaCheck, FaSmile, FaPlus, FaRegCopy } from "react-icons/fa";
import { FaCheckDouble } from "react-icons/fa6";
import { format } from "date-fns";
import { HiDotsVertical } from "react-icons/hi";
import useOutsideclick from "../../hooks/useOutsideclick";
import EmojiPicker from "emoji-picker-react";
import { RxCross2 } from "react-icons/rx";

const MessageBubble = ({
    message,
    theme,
    onReact,
    currentUser,
    deleteMessage,
}) => {
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [showReactions, setShowReactions] = useState(false);
    const [showOptions, setShowOptions] = useState(false);

    const messageRef = useRef(null);
    const optionRef = useRef(null);
    const emojiPickerRef = useRef(null);
    const reactionsMenuRef = useRef(null);

    const isUserMessage =
        message?.sender?._id === currentUser?._id;

    const bubbleClass = isUserMessage ? "chat-end" : "chat-start";

    const bubbleContentClass = isUserMessage
        ? `chat-bubble md:max-w-[50%] min-w-[130px] ${
              theme === "dark"
                  ? "bg-[#144d38] text-white"
                  : "bg-[#d9fdd3] text-black"
          }`
        : `chat-bubble md:max-w-[50%] min-w-[130px] ${
              theme === "dark"
                  ? "bg-[#202c33] text-white"
                  : "bg-white text-black"
          }`;

    const quickReactions = ["👍", "❤️", "😂", "😮", "😢", "🙏"];

    const handleReact = (emoji) => {
        if (!message?._id || !onReact) return;

        onReact(message._id, emoji);
        setShowEmojiPicker(false);
        setShowReactions(false);
    };

    useOutsideclick(emojiPickerRef, () => {
        if (showEmojiPicker) setShowEmojiPicker(false);
    });

    useOutsideclick(reactionsMenuRef, () => {
        if (showReactions) setShowReactions(false);
    });

    useOutsideclick(optionRef, () => {
        if (showOptions) setShowOptions(false);
    });

    if (!message) return null;

    const createdAt = message.createdAt
        ? new Date(message.createdAt)
        : null;

    const validDate =
        createdAt && !isNaN(createdAt.getTime());

    return (
        <div className={`chat ${bubbleClass}`}>
            <div
                className={`${bubbleContentClass} relative group`}
                ref={messageRef}
            >
                <div className="flex justify-center gap-2">
                    <div className="min-w-0">
                        {message.contentType === "text" && (
                            <p>{message.content}</p>
                        )}

                        {message.contentType === "image" && (
                            <div>
                                <img
                                    src={message.imageOrVideoUrl}
                                    alt="message"
                                    className="rounded-lg max-w-xs"
                                />
                                <p className="mt-1">{message.content}</p>
                            </div>
                        )}

                        {message.contentType === "video" && (
                            <div>
                                <video
                                    src={message.imageOrVideoUrl}
                                    controls
                                    className="rounded-lg max-w-xs"
                                />
                                <p className="mt-1">{message.content}</p>
                            </div>
                        )}
                    </div>

                    <div className="self-end flex items-center justify-end gap-1 text-xs opacity-60 mt-2 ml-2">
                        <span>
                            {validDate
                                ? format(createdAt, "HH:mm")
                                : ""}
                        </span>

                        {isUserMessage && (
                            <>
                                {message.messageStatus === "send" && (
                                    <FaCheck size={12} />
                                )}

                                {message.messageStatus === "delivered" && (
                                    <FaCheckDouble size={12} />
                                )}

                                {message.messageStatus === "read" && (
                                    <FaCheckDouble
                                        size={12}
                                        className="text-blue-500"
                                    />
                                )}
                            </>
                        )}
                    </div>

                    <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity z-20">
                        <button
                            onClick={() =>
                                setShowOptions((prev) => !prev)
                            }
                            className={`p-1 rounded-full ${
                                theme === "dark"
                                    ? "text-white"
                                    : "text-gray-800"
                            }`}
                        >
                            <HiDotsVertical size={18} />
                        </button>
                    </div>

                    <div
                        className={`absolute ${
                            isUserMessage ? "-left-10" : "-right-10"
                        } top-1/2 transform -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col gap-2`}
                    >
                        <button
                            onClick={() =>
                                setShowReactions((prev) => !prev)
                            }
                            className={`p-2 rounded-full ${
                                theme === "dark"
                                    ? "bg-[#202c33] hover:bg-[#202c33]/80"
                                    : "bg-white hover:bg-gray-100"
                            } shadow-lg`}
                        >
                            <FaSmile
                                className={
                                    theme === "dark"
                                        ? "text-gray-300"
                                        : "text-gray-600"
                                }
                            />
                        </button>
                    </div>
                </div>

                {showReactions && (
                    <div
                        ref={reactionsMenuRef}
                        className={`absolute -top-8 ${
                            isUserMessage ? "left-0" : "left-36"
                        } transform -translate-x-1/2 flex items-center bg-[#202c33]/90 rounded-full px-2 py-1.5 gap-1 shadow-lg z-50`}
                    >
                        {quickReactions.map((emoji, index) => (
                            <button
                                key={index}
                                onClick={() => handleReact(emoji)}
                                className="hover:scale-125 transition-transform p-1"
                            >
                                {emoji}
                            </button>
                        ))}

                        <div className="w-[1px] h-5 bg-gray-600 mx-1" />

                        <button
                            className="hover:bg-[#ffffff1a] rounded-full p-1"
                            onClick={() => {
                                setShowReactions(false);
                                setShowEmojiPicker(true);
                            }}
                        >
                            <FaPlus className="h-4 w-4 text-gray-300" />
                        </button>
                    </div>
                )}

                {showEmojiPicker && (
                    <div
                        ref={emojiPickerRef}
                        className="absolute left-0 mb-6 z-50"
                    >
                        <div className="relative">
                            <EmojiPicker
                                onEmojiClick={(emojiObject) =>
                                    handleReact(emojiObject.emoji)
                                }
                                theme={
                                    theme === "dark" ? "dark" : "light"
                                }
                            />

                            <button
                                onClick={() =>
                                    setShowEmojiPicker(false)
                                }
                                className="absolute top-2 right-2 text-gray-500 hover:text-gray-700"
                            >
                                <RxCross2 />
                            </button>
                        </div>
                    </div>
                )}

                {message.reactions?.length > 0 && (
                    <div
                        className={`absolute -bottom-5 ${
                            isUserMessage ? "right-2" : "left-2"
                        } ${
                            theme === "dark"
                                ? "bg-[#2a3942]"
                                : "bg-gray-200"
                        } rounded-full px-2 shadow-md`}
                    >
                        {message.reactions.map((reaction, index) => (
                            <span key={index} className="mr-1">
                                {reaction.emoji}
                            </span>
                        ))}
                    </div>
                )}

                {showOptions && (
                    <div
                        ref={optionRef}
                        className={`absolute top-8 right-1 z-50 w-36 rounded-xl shadow-lg py-2 text-sm ${
                            theme === "dark"
                                ? "bg-[#1d1f1f] text-white"
                                : "bg-gray-100 text-gray-800"
                        }`}
                    >
                        <button
                            onClick={() => {
                                if (message.contentType === "text") {
                                    navigator.clipboard
                                        .writeText(message.content)
                                        .catch((error) =>
                                            console.error(
                                                "Copy failed:",
                                                error
                                            )
                                        );
                                }

                                setShowOptions(false);
                            }}
                            className="flex items-center w-full px-4 py-2 gap-3 rounded-lg"
                        >
                            <FaRegCopy size={14} />
                            <span>Copy</span>
                        </button>

                        {isUserMessage && (
                            <button
                                onClick={() => {
                                    deleteMessage?.(message._id);
                                    setShowOptions(false);
                                }}
                                className="flex items-center w-full px-4 py-2 gap-3 rounded-lg text-red-600"
                            >
                                <FaRegCopy size={14} />
                                <span>Delete</span>
                            </button>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default MessageBubble;
*/



import React, { useRef, useState } from "react";
import { format, isValid } from "date-fns";
import { FaCheck, FaCheckDouble, FaSmile, FaPlus, FaRegCopy } from "react-icons/fa";
import { HiDotsVertical } from "react-icons/hi"
import useOutsideclick from "../../hooks/useOutsideclick";
import EmojiPicker from "emoji-picker-react";
import { RxCross2 } from "react-icons/rx"

const MessageBubble = ({
    message,
    theme,
    onReact,
    currentUser,
    deleteMessage,
    showDate
}) => {
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [showReactions, setShowReactions] = useState(false);
    const [showOptions, setShowOptions] = useState(false);

    const messageRef = useRef(null);
    const optionsRef = useRef(null);
    const emojiPickerRef = useRef(null);
    const reactionsMenuRef = useRef(null);


    // Identify sender and receiver
    const senderId = message.sender?._id || message.sender;
    const currentUserId = currentUser?._id;

    const isUserMessage =
        String(senderId) === String(currentUserId);

    // WhatsApp-style bubble colors
    const bubbleContentClass = isUserMessage
        ? theme === "dark"
            ? "bg-[#144d38] text-white rounded-lg rounded-tr-none"
            : "bg-[#d9fdd3] text-black rounded-lg rounded-tr-none"
        : theme === "dark"
            ? "bg-[#303430] text-white rounded-lg rounded-tl-none"
            : "bg-white text-black rounded-lg rounded-tl-none";

    // Message timestamp
    const messageDate = new Date(message.createdAt);

    const messageTime = isValid(messageDate)
        ? format(messageDate, "HH:mm")
        : "";

    // Quick reactions
    const quickReactions = ["👍", "❤️", "😂", "😮", "😢", "🙏"];

    const handleReact = (emoji) => {
        onReact(message._id, emoji);
        setShowEmojiPicker(false);
        setShowReactions(false);
    };

    useOutsideclick(emojiPickerRef, () => {
        if (showEmojiPicker) setShowEmojiPicker(false)
    })
    useOutsideclick(reactionsMenuRef, () => {
        if (showReactions) setShowReactions(false)
    })
    useOutsideclick(optionsRef, () => {
        if (showOptions) setShowOptions(false)
    })

    if (!message) return null;

    return (
        <>
            {/* Date separator */}
            {showDate && (
                <div className="w-full flex justify-center my-3">
                    <span className="text-xs px-3 py-1 rounded-md bg-gray-200 text-gray-700">
                        Today
                    </span>
                </div>
            )}

            {/* Message alignment */}
            <div
                className={`w-full flex ${isUserMessage ? "justify-end" : "justify-start"
                    } px-3 mb-2`}
            >
                {/* Message bubble */}
                <div
                    ref={messageRef}
                    className={`${bubbleContentClass} relative group flex flex-col w-fit min-w-[100px] max-w-[80%] md:max-w-[65%] px-3 pt-2 pb-1 shadow-sm`}
                >

                    {/* Text message */}
                    {message.contentType === "text" && (
                        <p className="text-sm whitespace-pre-wrap break-words leading-5">
                            {message.content}
                        </p>
                    )}

                    {/* Image message */}
                    {message.contentType === "image" && (
                        <div>
                            <img
                                src={message.imageOrVideoUrl}
                                alt="message"
                                className="rounded-md max-w-full max-h-64 object-cover"
                            />

                            {message.content && (
                                <p className="text-sm mt-1 whitespace-pre-wrap break-words">
                                    {message.content}
                                </p>
                            )}
                            {message.contentType === "video" && (
                                <div>
                                    <video
                                    src={message.imageOrVideoUrl}
                                    alt="image-video"
                                    controls
                                    className="rounded-lg max-w-xs"
                                    />
                                    <p className="mt-1">{message.content}</p>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Timestamp and tick marks */}
                    <div className="flex items-center justify-end gap-1 mt-1 ml-auto pl-4">

                        <span className="text-[10px] opacity-60 whitespace-nowrap">
                            {messageTime}
                        </span>

                        {/* Ticks only for sent messages */}
                        {isUserMessage && (
                            <>
                                {message.messageStatus === "send" && (
                                    <FaCheck size={12} className="text-gray-500" />
                                )}

                                {message.messageStatus === "delivered" && (
                                    <FaCheckDouble size={13} className="text-gray-500" />
                                )}

                                {message.messageStatus === "read" && (
                                    <FaCheckDouble size={13} className="text-blue-500" />
                                )}
                            </>
                        )}
                    </div>
                    <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity z-20">
                        <button
                            onClick={() => setShowOptions((prev) => !prev)}
                            className={`p-1 rounded-full ${theme === "dark" ? "text-white" : "text-gray-800"}`}
                        >
                            <HiDotsVertical size={10} />
                        </button>
                    </div>

                    <div
                        className={`absolute ${isUserMessage ? "-left-10" : "-right-10"
                            } top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col gap-2`}
                    >
                        <button
                            type="button"
                            onClick={() => setShowReactions((prev) => !prev)}
                            className={`p-2 rounded-full ${theme === "dark"
                                ? "bg-[#202c33] hover:bg-[#202c33]/80"
                                : "bg-white hover:bg-gray-100"
                                } shadow-lg`}
                        >
                            <FaSmile
                                className={theme === "dark" ? "text-gray-300" : "text-gray-600"}
                            />
                        </button>
                    </div>
                    {showReactions && (
                        <div
                            ref={reactionsMenuRef}
                            className={`absolute -top-10 ${isUserMessage ? "right-0" : "left-0"
                                } flex items-center bg-[#202c33]/95 rounded-full px-2 py-1.5 gap-1 shadow-lg z-50`}
                        >
                            {quickReactions.map((emoji, index) => (
                                <button
                                    key={index}
                                    type="button"
                                    onClick={() => handleReact(emoji)}
                                    className="hover:scale-125 transition-transform p-1"
                                >
                                    {emoji}
                                </button>
                            ))}

                            <div className="w-px h-5 bg-gray-600 mx-1"></div>

                            <button
                                type="button"
                                className="hover:bg-[#ffffff1a] rounded-full p-1"
                                onClick={() => setShowEmojiPicker(true)}
                            >
                                <FaPlus className="h-4 w-4 text-gray-300" />
                            </button>
                        </div>
                    )}

                    {showEmojiPicker && (
                        <div ref={emojiPickerRef} className="absolute left-0 mb-6 z-50">
                            <div className="relative">
                                <EmojiPicker
                                    onEmojiClick={(emojiObject) => handleReact(emojiObject.emoji)}
                                    theme={theme}
                                />
                                <button
                                    onClick={() => setShowEmojiPicker(false)}
                                    className="absolute top-2 right-2 text-gray-700"
                                >
                                    <RxCross2 />
                                </button>
                            </div>

                        </div>
                    )}

                    {message.reactions && message.reactions.length > 0 && (
                        <div
                            className={`absolute -bottom-5 ${isUserMessage ? "right-2" : "left-2"
                                } ${theme === "dark" ? "bg-[#2a3942]" : "bg-gray-200"
                                } rounded-full px-2 py-1 shadow-md flex items-center`}
                        >
                            {message.reactions.map((reaction, index) => (
                                <span key={index} className="mr-1 text-sm">
                                    {reaction.emoji}
                                </span>
                            ))}
                        </div>
                    )}
                    {showOptions && (
                        <div ref={optionsRef} className={`absolute top-8 right-1 z-50 w-36 rounded-xl shadow-lg py-2 text-sm ${theme === "dark" ? "bg-[#1d1f1f text-white]" : "bg-gray-100 text-black"}`}>
                              <button
                              onClick={() => {
                                if(message.contentType === "text"){
                                    navigator.clipboard.writeText(message.content)
                                }
                                setShowOptions(false)
                              }}
                              className="flex items-center w-full px-4 py-2 gap-3 rounded-lg"
                              >
                                <FaRegCopy size={14}/>
                                <span>Copy</span>
                              </button>
                              {isUserMessage && (
                                <button
                                onClick={() => {
                                    deleteMessage(message?._id)
                                    setShowOptions(false)
                                }}
                                className="flex items-center w-full px-4 py-2 gap-3 rounded-lg text-red-600"
                                >
                                    <FaRegCopy className="text-red-600" size={14}/>
                                    <span>Delete</span>
                                </button>
                              )}
                        </div>
                    )}
                </div>
            </div>
        </>
    );
};

export default MessageBubble;
