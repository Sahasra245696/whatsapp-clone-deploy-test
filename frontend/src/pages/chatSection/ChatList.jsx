
/*import React, { useState } from "react";
import useLayoutStore from "../../store/layoutStore";
import useThemeStore from "../../store/themeStore";
import useUserStore from "../../store/useUserStore";
import { FaSearch, FaPlus, FaUserCircle } from "react-icons/fa";
import { motion } from "framer-motion";

const formatTimestamp = (timestamp) => {
    if (!timestamp) return "";

    const date = new Date(timestamp);

    if (Number.isNaN(date.getTime())) return "";

    return date.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
    });
};

const ChatList = ({ contacts = [] }) => {
    const setSelectedContact = useLayoutStore(
        (state) => state.setSelectedContact
    );

    const selectedContact = useLayoutStore(
        (state) => state.selectedContact
    );

    const { theme } = useThemeStore();
    const { user } = useUserStore();

    const [searchTerms, setSearchTerms] = useState("");

    const filteredContacts = contacts.filter((contact) =>
        contact?.username
            ?.toLowerCase()
            .includes(searchTerms.toLowerCase())
    );

    const isDark = theme === "dark";

    return (
        <div
            className={`w-full h-full border-r ${
                isDark
                    ? "bg-[#111b21] border-gray-700"
                    : "bg-white border-gray-200"
            }`}
        >
            <div
                className={`p-4 flex justify-between items-center ${
                    isDark ? "text-white" : "text-gray-800"
                }`}
            >
                <h2 className="text-xl font-semibold">Chats</h2>

                <button
                    type="button"
                    aria-label="Start a new chat"
                    className="p-2 bg-green-500 text-white rounded-full hover:bg-green-600 transition-colors"
                    onClick={() => setSelectedContact(null)}
                >
                    <FaPlus />
                </button>
            </div>

            <div className="p-2">
                <div className="relative">
                    <FaSearch
                        className={`absolute left-3 top-1/2 -translate-y-1/2 ${
                            isDark ? "text-gray-400" : "text-gray-500"
                        }`}
                    />

                    <input
                        type="text"
                        placeholder="Search or start new chat"
                        value={searchTerms}
                        onChange={(event) =>
                            setSearchTerms(event.target.value)
                        }
                        className={`w-full pl-10 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 ${
                            isDark
                                ? "bg-gray-800 text-white border-gray-700 placeholder-gray-500"
                                : "bg-gray-100 text-black border-gray-200 placeholder-gray-400"
                        }`}
                    />
                </div>
            </div>

            <div className="overflow-y-auto h-[calc(100%-120px)]">
                {filteredContacts.map((contact) => {
                    const isSelected =
                        selectedContact?._id === contact?._id;

                    const lastMessage =
                        contact?.conversation?.lastMessage;

                    const receiverId =
                        typeof lastMessage?.receiver === "object"
                            ? lastMessage?.receiver?._id
                            : lastMessage?.receiver;

                    const showUnreadCount =
                        contact?.conversation?.unreadCount > 0 &&
                        String(receiverId) === String(user?._id);

                    return (
                        <motion.div
                            key={contact._id}
                            whileTap={{ scale: 0.99 }}
                            onClick={() => setSelectedContact(contact)}
                            className={`p-3 flex items-center cursor-pointer ${
                                isDark
                                    ? isSelected
                                        ? "bg-gray-700"
                                        : "hover:bg-gray-800"
                                    : isSelected
                                      ? "bg-gray-200"
                                      : "hover:bg-gray-100"
                            }`}
                        >
                            {contact?.profilePicture ? (
                                <img
                                    src={contact.profilePicture}
                                    alt={contact?.username || "User"}
                                    className="w-12 h-12 rounded-full object-cover"
                                />
                            ) : (
                                <FaUserCircle
                                    className={`w-12 h-12 ${
                                        isDark
                                            ? "text-gray-400"
                                            : "text-gray-500"
                                    }`}
                                />
                            )}

                            <div className="ml-3 flex-1 min-w-0">
                                <div className="flex justify-between items-baseline gap-2">
                                    <h2
                                        className={`font-semibold truncate ${
                                            isDark
                                                ? "text-white"
                                                : "text-black"
                                        }`}
                                    >
                                        {contact?.username || "New user"}
                                    </h2>

                                    {lastMessage?.createdAt && (
                                        <span
                                            className={`text-xs shrink-0 ${
                                                isDark
                                                    ? "text-gray-400"
                                                    : "text-gray-500"
                                            }`}
                                        >
                                            {formatTimestamp(
                                                lastMessage.createdAt
                                            )}
                                        </span>
                                    )}
                                </div>

                                <div className="flex justify-between items-center gap-2">
                                    <p
                                        className={`text-sm truncate ${
                                            isDark
                                                ? "text-gray-400"
                                                : "text-gray-500"
                                        }`}
                                    >
                                        {lastMessage?.content || ""}
                                    </p>

                                    {showUnreadCount && (
                                        <span className="text-xs font-semibold min-w-5 h-5 px-1 flex items-center justify-center bg-green-500 text-white rounded-full">
                                            {contact.conversation.unreadCount}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </motion.div>
                    );
                })}

                {filteredContacts.length === 0 && (
                    <p
                        className={`text-center text-sm p-4 ${
                            isDark ? "text-gray-400" : "text-gray-500"
                        }`}
                    >
                        No contacts found.
                    </p>
                )}
            </div>
        </div>
    );
};

export default ChatList;
*/

import React, { useState } from 'react';
import useLayoutStore from '../../store/layoutStore';
import useThemeStore from '../../store/themeStore';
import { FaPlus, FaSearch, FaUserCircle } from 'react-icons/fa';
import { motion } from 'framer-motion';
import formatTime from '../../store/utils/formatTime';
import useUserStore from '../../store/useUserStore';

const ChatList = ({ contacts = [] }) => {
    const setSelectedContact = useLayoutStore(
        (state) => state.setSelectedContact
    );

    const selectedContact = useLayoutStore(
        (state) => state.selectedContact
    );

    const { theme } = useThemeStore();
    const { user } = useUserStore();

    const [searchTerms, setSearchTerms] = useState("");

    const filteredContacts = contacts.filter((contact) =>
        contact?.username?.toLowerCase().includes(searchTerms.toLowerCase())
    );
    console.log("Contacts:", contacts);
    return (
        <div className={`w-full border-r h-screen ${theme === 'dark'
                ? "bg-[rgb(17,27,33)] border-gray-700"
                : "bg-white border-gray-300"
            }`}>

            <div className={`p-4 flex justify-between ${theme === 'dark' ? "text-white" : "text-gray-800"
                }`}>
                <h2 className="text-xl font-semibold">
                    Chats
                </h2>

                <button className="p-2 bg-green-500 text-white rounded-full hover:bg-green-600 transition-colors">
                    <FaPlus />
                </button>
            </div>

            <div className="p-2">
                <div className="relative">
                    <FaSearch
                        className={`absolute left-3 top-1/2 transform -translate-y-1/2 ${theme === "dark"
                                ? "text-gray-400"
                                : "text-gray-800"
                            }`}
                    />

                    <input
                        type="text"
                        placeholder="search or start new chat"
                        className={`w-full pl-10 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 ${theme === "dark"
                                ? "bg-gray-800 text-white border-gray-700 placeholder-gray-500"
                                : "bg-gray-100 text-black border-gray-200 placeholder-gray-400"
                            }`}
                        value={searchTerms}
                        onChange={(e) => setSearchTerms(e.target.value)}
                    />
                </div>
            </div>

            <div className="overflow-y-auto h-[calc(100vh-120px)]">
                {filteredContacts.map((contact) => (
                    <motion.div
                        key={contact?._id}
                        onClick={() => setSelectedContact(contact)}
                        whileHover={{ scale: 1.01 }}
                        className={`p-3 flex items-center cursor-pointer ${theme === 'dark'
                                ? selectedContact?._id === contact?._id
                                    ? "bg-gray-700"
                                    : "hover:bg-gray-800"
                                : selectedContact?._id === contact?._id
                                    ? "bg-gray-200"
                                    : "hover:bg-gray-100"
                            }`}
                    >
                        {contact?.profilePicture ? (
                            <img
                                src={contact.profilePicture}
                                alt={contact?.username || "User"}
                                className="w-12 h-12 rounded-full object-cover"
                                onError={(e) => {
                                    e.currentTarget.style.display = "none";
                                }}
                            />
                        ) : (
                            <FaUserCircle className="w-12 h-12 text-gray-400" />
                        )}
                        <div className='ml-3 flex-1'>
                            <div className='flex justify-between items-baseline'>
                                <h2 className={`font-semibold ${theme === "dark" ? "text-white" : "text-black"}`}>
                                    {contact?.username}
                                </h2>

                                {contact?.conversation && (
                                    <span className={`text-xs ${theme === 'dark' ? "text-gray-400"  : "text-gray-500"}`}>
                                        {formatTime(contact?.conversation?.lastMessage?.createdAt)}
                                    </span>
                                )}
                            </div>
                            <div className='flex justify-between items-baseline'>
                                <p className={`text-sm ${theme === 'dark' ? "text-gray-400" : "text-gray-500"} truncate`}>
                                    {contact?.conversation?.lastMessage?.content}
                                </p>
                                {contact?.conversation && contact?.conversation?.unreadCount > 0 && contact?.conversation?.lastMessage?.receiver  === user?._id && (
                                    <p className={`text-sm font-semibold w-6 h-6 flex items-center justify-center bg-green-500 ${theme === 'dark' ? "text-gray-900" : "text-gray-900"} rounded-full`}>
                                        {contact?.conversation?.unreadCount}
                                    </p>
                                )}
                            </div>

                        </div>
                    </motion.div>
                ))}
            </div>
        </div>
    );
};

export default ChatList;
