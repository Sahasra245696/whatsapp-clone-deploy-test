
import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    FaChevronDown,
    FaChevronLeft,
    FaChevronRight,
    FaEye,
    FaTrash,
    FaTimes
} from "react-icons/fa";

const StatusPreview = ({
    contact,
    currentIndex = 0,
    onClose,
    onPrev,
    onNext,
    onDelete,
    theme,
    currentUser,
    loading
}) => {
    const [progress, setProgress] = useState(0);
    const [showViewers, setShowViewers] = useState(false);

    const statuses = contact?.statuses || [];
    const currentStatus = statuses[currentIndex];

    const isOwnerStatus =
        String(contact?.id) === String(currentUser?._id);

    // Format status timestamp
    const formatTimestamp = (timestamp) => {
        if (!timestamp) return "";

        const date = new Date(timestamp);

        if (Number.isNaN(date.getTime())) return "";

        return date.toLocaleString([], {
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    // Automatically move to next status
    useEffect(() => {
        if (!currentStatus) return;

        setProgress(0);

        let current = 0;

        const interval = setInterval(() => {
            current += 2;
            setProgress(current);

            if (current >= 100) {
                clearInterval(interval);
                onNext?.();
            }
        }, 100);

        return () => clearInterval(interval);
    }, [currentIndex, contact?.id]);

    // Reset viewers panel when status changes
    useEffect(() => {
        setShowViewers(false);
    }, [currentIndex]);

    const handleViewersToggle = () => {
        setShowViewers((prev) => !prev);
    };

    const handleDeleteStatus = async () => {
        if (!currentStatus?.id || !onDelete) return;

        try {
            await onDelete(currentStatus.id);

            if (statuses.length === 1) {
                onClose?.();
            } else if (currentIndex > 0) {
                onPrev?.();
            } else {
                onNext?.();
            }
        } catch (error) {
            console.error("Error deleting status:", error);
        }
    };

    if (!currentStatus) return null;

    const viewers = currentStatus.viewers || [];

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="fixed inset-0 h-full w-full bg-black bg-opacity-90 z-50 flex items-center justify-center"
                style={{ backdropFilter: "blur(5px)" }}
                onClick={onClose}
            >
                <div
                    className="relative w-full h-full max-w-4xl mx-auto flex justify-center items-center"
                    onClick={(e) => e.stopPropagation()}
                >
                    <div
                        className={`w-full h-full ${
                            theme === "dark"
                                ? "bg-[#202c33]"
                                : "bg-gray-800"
                        } relative overflow-hidden`}
                    >
                        {/* Status progress bars */}
                        <div className="absolute top-0 left-0 right-0 flex justify-between p-4 z-20 gap-1">
                            {statuses.map((_, index) => (
                                <div
                                    key={index}
                                    className="h-1 bg-gray-400 bg-opacity-50 flex-1 rounded-full overflow-hidden"
                                >
                                    <div
                                        className="h-full bg-white transition-all duration-100 ease-linear rounded-full"
                                        style={{
                                            width:
                                                index < currentIndex
                                                    ? "100%"
                                                    : index === currentIndex
                                                    ? `${progress}%`
                                                    : "0%"
                                        }}
                                    />
                                </div>
                            ))}
                        </div>

                        {/* User information */}
                        <div className="absolute top-8 left-4 right-16 z-10 flex items-center justify-between">
                            <div className="flex items-center space-x-3">
                                <img
                                    src={
                                        contact?.avatar ||
                                        "https://placehold.co/100x100?text=User"
                                    }
                                    alt={contact?.name || "User"}
                                    className="w-10 h-10 rounded-full object-cover border-2 border-white"
                                />

                                <div>
                                    <p className="text-white font-semibold">
                                        {contact?.name || "User"}
                                    </p>

                                    <p className="text-gray-300 text-sm">
                                        {formatTimestamp(
                                            currentStatus.timestamp
                                        )}
                                    </p>
                                </div>
                            </div>

                            {/* Delete status */}
                            {isOwnerStatus && (
                                <button
                                    onClick={handleDeleteStatus}
                                    disabled={loading}
                                    className="text-white bg-red-500 bg-opacity-70 rounded-full p-2 hover:bg-opacity-90 transition-all disabled:opacity-50"
                                    title="Delete status"
                                >
                                    <FaTrash className="h-4 w-4" />
                                </button>
                            )}
                        </div>

                        {/* Status content */}
                        <div className="w-full h-full flex items-center justify-center">
                            {currentStatus.contentType === "text" ? (
                                <div className="text-white text-center p-8">
                                    <p className="text-2xl font-medium break-words">
                                        {currentStatus.media}
                                    </p>
                                </div>
                            ) : currentStatus.contentType === "image" ? (
                                <img
                                    src={currentStatus.media}
                                    alt="Status"
                                    className="max-w-full max-h-full object-contain"
                                />
                            ) : currentStatus.contentType === "video" ? (
                                <video
                                    key={currentStatus.id}
                                    src={currentStatus.media}
                                    controls
                                    autoPlay
                                    muted
                                    className="max-w-full max-h-full object-contain"
                                />
                            ) : null}
                        </div>

                        {/* Close button */}
                        <button
                            onClick={onClose}
                            className="absolute top-4 right-4 text-white bg-black bg-opacity-50 rounded-full p-3 hover:bg-opacity-70 transition-all z-30"
                            title="Close"
                        >
                            <FaTimes className="h-5 w-5" />
                        </button>

                        {/* Previous status */}
                        {currentIndex > 0 && (
                            <button
                                onClick={onPrev}
                                className="absolute left-4 top-1/2 -translate-y-1/2 text-white bg-black bg-opacity-50 rounded-full p-3 hover:bg-opacity-70 z-10"
                                title="Previous status"
                            >
                                <FaChevronLeft className="h-5 w-5" />
                            </button>
                        )}

                        {/* Next status */}
                        {currentIndex < statuses.length - 1 && (
                            <button
                                onClick={onNext}
                                className="absolute right-4 top-1/2 -translate-y-1/2 text-white bg-black bg-opacity-50 rounded-full p-3 hover:bg-opacity-70 z-10"
                                title="Next status"
                            >
                                <FaChevronRight className="h-5 w-5" />
                            </button>
                        )}

                        {/* Viewers section - only for owner's statuses */}
                        {isOwnerStatus && (
                            <div className="absolute bottom-4 left-4 right-4 z-20">
                                <button
                                    onClick={handleViewersToggle}
                                    className="flex items-center justify-between w-full text-white bg-black bg-opacity-50 rounded-lg px-4 py-3 hover:bg-opacity-70 transition-all"
                                >
                                    <div className="flex items-center space-x-2">
                                        <FaEye className="w-4 h-4" />

                                        <span>
                                            {viewers.length}{" "}
                                            {viewers.length === 1
                                                ? "view"
                                                : "views"}
                                        </span>
                                    </div>

                                    <FaChevronDown
                                        className={`w-4 h-4 transition-transform ${
                                            showViewers ? "rotate-180" : ""
                                        }`}
                                    />
                                </button>

                                <AnimatePresence>
                                    {showViewers && (
                                        <motion.div
                                            initial={{
                                                opacity: 0,
                                                height: 0
                                            }}
                                            animate={{
                                                opacity: 1,
                                                height: "auto"
                                            }}
                                            exit={{
                                                opacity: 0,
                                                height: 0
                                            }}
                                            className="mt-2 bg-black bg-opacity-70 rounded-lg p-4 max-h-40 overflow-y-auto"
                                        >
                                            {loading ? (
                                                <p className="text-white text-center">
                                                    Loading viewers...
                                                </p>
                                            ) : viewers.length > 0 ? (
                                                <div className="space-y-3">
                                                    {viewers.map(
                                                        (viewer, index) => (
                                                            <div
                                                                key={
                                                                    viewer?._id ||
                                                                    index
                                                                }
                                                                className="flex items-center space-x-3"
                                                            >
                                                                <img
                                                                    src={
                                                                        viewer?.profilePicture ||
                                                                        "https://placehold.co/100x100?text=User"
                                                                    }
                                                                    alt={
                                                                        viewer?.username ||
                                                                        "Viewer"
                                                                    }
                                                                    className="h-8 w-8 rounded-full object-cover"
                                                                />

                                                                <span className="text-white">
                                                                    {viewer?.username ||
                                                                        "User"}
                                                                </span>
                                                            </div>
                                                        )
                                                    )}
                                                </div>
                                            ) : (
                                                <p className="text-white text-center">
                                                    No viewers yet
                                                </p>
                                            )}
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        )}
                    </div>
                </div>
            </motion.div>
        </AnimatePresence>
    );
};

export default StatusPreview;
