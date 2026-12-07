/*
import React, { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { FaWhatsapp, FaUserCircle, FaCog } from "react-icons/fa";
import { IoMdRadioButtonOn } from "react-icons/io";

import useThemeStore from "../store/themeStore";
import useUserStore from "../store/useUserStore";
import useLayoutStore from "../store/layoutStore";

const Sidebar = () => {
    const location = useLocation();

    const [isMobile, setIsMobile] = useState(
        () => window.innerWidth < 768
    );

    const { theme } = useThemeStore();
    const { user } = useUserStore();

    const activeTab = useLayoutStore(
        (state) => state.activeTab
    );

    const setActiveTab = useLayoutStore(
        (state) => state.setActiveTab
    );

    const selectedContact = useLayoutStore(
        (state) => state.selectedContact
    );

    useEffect(() => {
        const handleResize = () => {
            setIsMobile(window.innerWidth < 768);
        };

        window.addEventListener("resize", handleResize);

        return () => {
            window.removeEventListener("resize", handleResize);
        };
    }, []);

    useEffect(() => {
        if (location.pathname === "/") {
            setActiveTab("chats");
        } else if (location.pathname === "/status") {
            setActiveTab("status");
        } else if (location.pathname === "/user-profile") {
            setActiveTab("profile");
        } else if (location.pathname === "/setting") {
            setActiveTab("setting");
        }
    }, [location.pathname, setActiveTab]);

    if (isMobile && selectedContact) {
        return null;
    }

    const getIconColor = (tab) => {
        if (activeTab === tab) {
            return theme === "dark"
                ? "text-gray-800"
                : "text-gray-900";
        }

        return theme === "dark"
            ? "text-gray-300"
            : "text-gray-800";
    };

    const getLinkClass = (tab) =>
        `flex items-center justify-center rounded-full ${
            isMobile ? "" : "mb-8"
        } ${
            activeTab === tab
                ? "bg-gray-300 shadow-sm p-2"
                : "p-2"
        } focus:outline-none`;

    const SidebarContent = (
        <>
            <Link
                to="/"
                onClick={() => setActiveTab("chats")}
                className={getLinkClass("chats")}
                aria-label="Chats"
            >
                <FaWhatsapp
                    className={`h-6 w-6 ${getIconColor("chats")}`}
                />
            </Link>

            <Link
                to="/status"
                onClick={() => setActiveTab("status")}
                className={getLinkClass("status")}
                aria-label="Status"
            >
                <IoMdRadioButtonOn
                    className={`h-6 w-6 ${getIconColor("status")}`}
                />
            </Link>

            {!isMobile && <div className="flex-grow" />}

            <Link
                to="/user-profile"
                onClick={() => setActiveTab("profile")}
                className={getLinkClass("profile")}
                aria-label="Profile"
            >
                {user?.profilePicture ? (
                    <img
                        src={user.profilePicture}
                        alt="Profile"
                        className="h-6 w-6 rounded-full object-cover"
                    />
                ) : (
                    <FaUserCircle
                        className={`h-6 w-6 ${getIconColor("profile")}`}
                    />
                )}
            </Link>

            <Link
                to="/setting"
                onClick={() => setActiveTab("setting")}
                className={getLinkClass("setting")}
                aria-label="Settings"
            >
                <FaCog
                    className={`h-6 w-6 ${getIconColor("setting")}`}
                />
            </Link>
        </>
    );

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
            className={`${
                isMobile
                    ? "fixed bottom-0 left-0 right-0 h-16 flex-row justify-around"
                    : "w-16 h-screen flex-col justify-between border-r-2"
            } ${
                theme === "dark"
                    ? "bg-gray-800 border-gray-600"
                    : "bg-gray-100 border-gray-300"
            } bg-opacity-90 flex items-center py-4 shadow-lg z-40`}
        >
            {SidebarContent}
        </motion.div>
    );
};

export default Sidebar;
*/

import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';

import useThemeStore from '../store/themeStore';
import useUserStore from '../store/useUserStore';
import useLayoutStore from '../store/layoutStore';

import { FaWhatsapp, FaUserCircle, FaCog } from 'react-icons/fa';
import { motion } from 'framer-motion';
import { MdRadioButtonChecked } from 'react-icons/md';

const Sidebar = () => {
    const location = useLocation();

    const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

    const { theme } = useThemeStore();
    const { user } = useUserStore();

    const { activeTab, setActiveTab, selectedContact } = useLayoutStore();

    useEffect(() => {
        const handleResize = () => {
            setIsMobile(window.innerWidth < 768);
        };

        window.addEventListener("resize", handleResize);

        return () => window.removeEventListener("resize", handleResize);
    }, []);

    useEffect(() => {
        if (location.pathname === '/') {
            setActiveTab("chats");
        } else if (location.pathname === '/status') {
            setActiveTab("status");
        } else if (location.pathname === '/user-profile') {
            setActiveTab("profile");
        } else if (location.pathname === '/setting') {
            setActiveTab("setting");
        }
    }, [location.pathname, setActiveTab]);

    if (isMobile && selectedContact) {
        return null;
    }

    const SidebarContent = (
        <>
            <Link
                to="/"
                className={`${isMobile ? "" : "mb-8"} ${
                    activeTab === "chats" ? "bg-gray-300 shadow-sm p-2 rounded-full" : ""
                } focus:outline-none`}
            >
                <FaWhatsapp
                    className={`h-6 w-6 ${
                        activeTab === "chats"
                            ? theme === "dark" ? "text-gray-800" : ""
                            : theme === "dark" ? "text-gray-300" : "text-gray-800"
                    }`}
                />
            </Link>

            <Link
                to="/status"
                className={`${isMobile ? "" : "mb-8"} ${
                    activeTab === "status" ? "bg-gray-300 shadow-sm p-2 rounded-full" : ""
                } focus:outline-none`}
            >
                <MdRadioButtonChecked
                    className={`h-6 w-6 ${
                        activeTab === "status"
                            ? theme === "dark" ? "text-gray-800" : ""
                            : theme === "dark" ? "text-gray-300" : "text-gray-800"
                    }`}
                />
            </Link>

            {!isMobile && <div className="flex-grow" />}

            <Link
                to="/user-profile"
                className={`${isMobile ? "" : "mb-8"} ${
                    activeTab === "profile" ? "bg-gray-300 shadow-sm p-2 rounded-full" : ""
                } focus:outline-none`}
            >
                {user?.profilePicture ? (
                    <img
                        src={user.profilePicture}
                        alt="Profile"
                        className="h-7 w-7 rounded-full object-cover"
                    />
                ) : (
                    <FaUserCircle
                        className={`h-6 w-6 ${
                            activeTab === "profile"
                                ? theme === "dark" ? "text-gray-800" : ""
                                : theme === "dark" ? "text-gray-300" : "text-gray-800"
                        }`}
                    />
                )}
            </Link>

            <Link
                to="/setting"
                className={`${isMobile ? "" : "mb-8"} ${
                    activeTab === "setting" ? "bg-gray-300 shadow-sm p-2 rounded-full" : ""
                } focus:outline-none`}
            >
                <FaCog
                    className={`h-6 w-6 ${
                        activeTab === "setting"
                            ? theme === "dark" ? "text-gray-800" : ""
                            : theme === "dark" ? "text-gray-300" : "text-gray-800"
                    }`}
                />
            </Link>
        </>
    );

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
            className={`
                ${isMobile
                    ? "fixed bottom-0 left-0 right-0 h-16"
                    : "w-16 h-screen border-r"
                }
                ${theme === "dark"
                    ? "bg-gray-800 border-gray-700"
                    : "bg-[#eff2fe] border-gray-200"
                }
                bg-opacity-90 flex items-center py-4 shadow-lg
                ${isMobile ? "flex-row justify-around" : "flex-col justify-between"}
            `}
        >
            {SidebarContent}
        </motion.div>
    );
};

export default Sidebar;
