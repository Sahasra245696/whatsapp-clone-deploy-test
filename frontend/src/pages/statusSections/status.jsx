
import React, { useEffect, useState } from "react";
import useThemeStore from "../../store/themeStore";
import useUserStore from "../../store/useUserStore";
import useStatusStore from "../../store/useStatusStore";
import Layout from "../../components/Layout";
import StatusPreview from "./statusPreview";

import { motion } from "framer-motion";
import { RxCross2 } from "react-icons/rx";
import { format, isValid } from "date-fns";
import {
  FaEllipsisH,
  FaCamera,
  FaPlus,
  FaUserCircle
} from "react-icons/fa";

// Format status timestamp
const formatTimestamp = (timestamp) => {
  if (!timestamp) return "";

  const date = new Date(timestamp);

  if (!isValid(date)) return "";

  return ` • ${format(date, "HH:mm")}`;
};

const Status = () => {
  const [previewContact, setPreviewContact] = useState(null);
  const [curretnStatusIndex, setCurretnStatusIndex] = useState(0);
  const [showOption, setShowOption] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newStatus, setNewStatus] = useState("");
  const [filePreview, setFilePreveiw] = useState(null);

  const { theme } = useThemeStore();
  const { user } = useUserStore();

  const {
    statuses = [],
    loading,
    error,
    fetchStatuses,
    cleanupSocket,
    createStatus,
    viewStatus,
    deleteStatus,
    getUserStatuses,
    getOtherStatuses,
    clearError,
    initializeSocket
  } = useStatusStore();

  // Get current user's and other users' statuses
  const userStatus = user?._id
    ? getUserStatuses(user._id)
    : null;

  const otherStatus = user?._id
    ? getOtherStatuses(user._id) || []
    : [];

  // Fetch statuses and initialize socket
  useEffect(() => {
    fetchStatuses();
    initializeSocket();

    return () => {
      cleanupSocket();
    };
  }, [
    user?._id,
    fetchStatuses,
    initializeSocket,
    cleanupSocket
  ]);

  // Clear errors when component unmounts
  useEffect(() => {
    return () => {
      clearError();
    };
  }, [clearError]);

  // Handle file selection
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (
      !file.type.startsWith("image/") &&
      !file.type.startsWith("video/")
    ) {
      return;
    }

    setSelectedFile(file);

    if (filePreview) {
      URL.revokeObjectURL(filePreview);
    }

    setFilePreveiw(URL.createObjectURL(file));

    e.target.value = "";
  };

  // Create status
  const handleCreateStatus = async () => {
    if (!newStatus.trim() && !selectedFile) return;

    try {
      await createStatus({
        content: newStatus.trim(),
        file: selectedFile
      });

      if (filePreview) {
        URL.revokeObjectURL(filePreview);
      }

      setNewStatus("");
      setSelectedFile(null);
      setFilePreveiw(null);
      setShowCreateModal(false);

      await fetchStatuses();

    } catch (error) {
      console.error("Error creating status:", error);
    }
  };

  // View status
  const handleViewStatus = async (statusId) => {
    if (!statusId) return;

    try {
      await viewStatus(statusId);
    } catch (error) {
      console.error("Error viewing status:", error);
    }
  };

  // Close status preview
  const handlePreviewClose = () => {
    setPreviewContact(null);
    setCurretnStatusIndex(0);
  };

  // Delete status
  const handleDeleteStatus = async (statusId) => {
    try {
      await deleteStatus(statusId);

      setShowOption(false);
      handlePreviewClose();

      await fetchStatuses();

    } catch (error) {
      console.error("Error deleting status:", error);
    }
  };

  // Next status
  const handlePreviewNext = () => {
    if (
      previewContact &&
      curretnStatusIndex < previewContact.statuses.length - 1
    ) {
      const nextIndex = curretnStatusIndex + 1;

      setCurretnStatusIndex(nextIndex);

      const nextStatus = previewContact.statuses[nextIndex];

      if (nextStatus) {
        handleViewStatus(nextStatus._id || nextStatus.id);
      }
    } else {
      handlePreviewClose();
    }
  };

  // Previous status
  const handlePreviewprev = () => {
    setCurretnStatusIndex((prev) => Math.max(prev - 1, 0));
  };

  // Open status preview
  const handleStatusPreview = (contact, statusIndex = 0) => {
    if (!contact?.statuses?.length) return;

    setPreviewContact(contact);
    setCurretnStatusIndex(statusIndex);

    const selectedStatus = contact.statuses[statusIndex];

    if (selectedStatus) {
      handleViewStatus(
        selectedStatus._id || selectedStatus.id
      );
    }
  };

  // Close create status modal
  const handleCloseCreateModal = () => {
    if (filePreview) {
      URL.revokeObjectURL(filePreview);
    }

    setShowCreateModal(false);
    setNewStatus("");
    setSelectedFile(null);
    setFilePreveiw(null);
  };

  return (
    <Layout
      showChatWindow={false}
      isStatusPreviewOpen={Boolean(previewContact)}
      statusPreviewContent={
        previewContact && (
          <StatusPreview
            contact={previewContact}
            currentIndex={curretnStatusIndex}
            onClose={handlePreviewClose}
            onNext={handlePreviewNext}
            onPrev={handlePreviewprev}
            onDelete={handleDeleteStatus}
            theme={theme}
            currentUser={user}
          />
        )
      }
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
        className={`flex-1 h-screen border-r ${theme === "dark"
            ? "bg-[rgb(12,19,24)] text-white border-gray-600"
            : "bg-gray-100 text-black"
          }`}
      >
        {/* Header */}
        <div
          className={`flex justify-between items-center shadow-md p-4 ${theme === "dark"
              ? "bg-[rgb(17,27,33)]"
              : "bg-white"
            }`}
        >
          <h2 className="text-2xl font-bold">
            Status
          </h2>
        </div>

        {/* Error message */}
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mx-4 mt-2">
            <span className="block sm:inline">
              {error}
            </span>

            <button
              onClick={clearError}
              className="float-right text-red-500 hover:text-red-700"
            >
              <RxCross2 className="h-5 w-5" />
            </button>
          </div>
        )}

        <div className="overflow-y-auto h-[calc(100vh-64px)]">

          {/* My Status */}
          <div
            className={`flex p-3 space-x-4 shadow-md ${theme === "dark"
                ? "bg-[rgb(17,27,33)]"
                : "bg-white"
              }`}
          >
            <div
              className="relative cursor-pointer"
              onClick={() =>
                userStatus
                  ? handleStatusPreview(userStatus)
                  : setShowCreateModal(true)
              }
            >
              {/* Profile picture or fallback */}
              {user?.profilePicture ? (
                <img
                  src={user.profilePicture}
                  alt={user?.username || "Profile"}
                  className="w-12 h-12 rounded-full object-cover"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-gray-400 flex items-center justify-center">
                  <FaUserCircle className="text-white text-3xl" />
                </div>
              )}

              {/* Status ring */}
              {userStatus?.statuses?.length > 0 && (
                <svg
                  className="absolute top-0 left-0 w-12 h-12"
                  viewBox="0 0 100 100"
                >
                  {userStatus.statuses.map((_, index) => {
                    const circumference = 2 * Math.PI * 48;
                    const segmentLength =
                      circumference / userStatus.statuses.length;

                    const offset = index * segmentLength;

                    return (
                      <circle
                        key={index}
                        cx="50"
                        cy="50"
                        r="48"
                        fill="none"
                        stroke="#25D366"
                        strokeWidth={4}
                        strokeDasharray={`${segmentLength - 5} 5`}
                        strokeDashoffset={-offset}
                        transform="rotate(-90 50 50)"
                      />
                    );
                  })}
                </svg>
              )}

              {/* Add status button */}
              <button
                className="absolute bottom-0 right-0 bg-green-500 text-white p-1 rounded-full"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowCreateModal(true);
                }}
              >
                <FaPlus className="h-2 w-2" />
              </button>
            </div>

            <div className="flex flex-col items-start flex-1">
              <p className="font-semibold">
                My Status
              </p>

              <p
                className={`text-sm ${theme === "dark"
                    ? "text-gray-400"
                    : "text-gray-500"
                  }`}
              >
                {userStatus?.statuses?.length > 0
                  ? `${userStatus.statuses.length} status${userStatus.statuses.length > 1 ? "es" : ""}${formatTimestamp(
                    userStatus.statuses[userStatus.statuses.length - 1].timestamp ||
                    userStatus.statuses[userStatus.statuses.length - 1].createdAt
                  )}`
                  : "Tap to add status update"
                }
              </p>
            </div>

            {/* Options */}
            {userStatus?.statuses?.length > 0 && (
              <button
                className="ml-auto"
                onClick={() => setShowOption(!showOption)}
              >
                <FaEllipsisH
                  className={`h-5 w-5 ${theme === "dark"
                      ? "text-gray-400"
                      : "text-gray-500"
                    }`}
                />
              </button>
            )}
          </div>

          {/* My status options */}
          {showOption && userStatus && (
            <div
              className={`shadow-md p-2 ${theme === "dark"
                  ? "bg-[rgb(17,27,33)]"
                  : "bg-white"
                }`}
            >
              <button
                className="w-full text-left text-green-500 py-2 hover:bg-gray-100 px-2 rounded flex items-center"
                onClick={() => {
                  setShowCreateModal(true);
                  setShowOption(false);
                }}
              >
                <FaCamera className="inline-block mr-2" />
                Add Status
              </button>

              <button
                className="w-full text-left text-blue-500 py-2 hover:bg-gray-100 px-2 rounded"
                onClick={() => {
                  handleStatusPreview(userStatus);
                  setShowOption(false);
                }}
              >
                View Status
              </button>
            </div>
          )}

          {/* Loading */}
          {loading && (
            <div className="flex justify-center items-center p-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-500" />
            </div>
          )}

          {/* Recent Updates */}
          {!loading && otherStatus.length > 0 && (
            <div
              className={`p-4 space-y-4 shadow-md mt-4 ${theme === "dark"
                  ? "bg-[rgb(17,27,32)]"
                  : "bg-white"
                }`}
            >
              <h3
                className={`font-semibold ${theme === "dark"
                    ? "text-gray-400"
                    : "text-gray-500"
                  }`}
              >
                Recent Updates
              </h3>

              {otherStatus.map((contact) => (
                <div
                  key={contact.id}
                  onClick={() => handleStatusPreview(contact)}
                  className="flex items-center gap-3 py-3 cursor-pointer"
                >
                  <div className="w-14 h-14 rounded-full border-2 border-green-500 p-1">
                    {contact.avatar ? (
                      <img
                        src={contact.avatar}
                        alt={contact.name || "Contact"}
                        className="w-full h-full rounded-full object-cover"
                      />
                    ) : (
                      <FaUserCircle className="w-full h-full text-gray-400" />
                    )}
                  </div>

                  <div className="flex-1">
                    <p className="font-semibold">
                      {contact.name}
                    </p>

                    <p
                      className={`text-sm ${theme === "dark"
                          ? "text-gray-400"
                          : "text-gray-500"
                        }`}
                    >
                      {contact.statuses?.length || 0} updates
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* No statuses */}
          {!loading && statuses.length === 0 && (
            <div className="flex flex-col items-center justify-center p-8 text-center">
              <div
                className={`text-6xl mb-4 ${theme === "dark"
                    ? "text-gray-600"
                    : "text-gray-300"
                  }`}
              >
                📱
              </div>

              <h3
                className={`text-lg font-semibold mb-4 ${theme === "dark"
                    ? "text-gray-400"
                    : "text-gray-600"
                  }`}
              >
                No Status Updated yet
              </h3>

              <p
                className={`text-sm ${theme === "dark"
                    ? "text-gray-500"
                    : "text-gray-600"
                  }`}
              >
                Be the first to share a status update
              </p>
            </div>
          )}
        </div>

        {/* Create Status Modal */}
        {showCreateModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div
              className={`p-6 rounded-lg max-w-md w-full mx-4 ${theme === "dark"
                  ? "bg-gray-800"
                  : "bg-white"
                }`}
            >
              <h3
                className={`text-lg font-semibold mb-4 ${theme === "dark"
                    ? "text-white"
                    : "text-black"
                  }`}
              >
                Create Status
              </h3>

              {/* File preview */}
              {filePreview && (
                <div className="mb-4">
                  {selectedFile?.type.startsWith("video/") ? (
                    <video
                      src={filePreview}
                      controls
                      className="w-full h-32 object-cover rounded"
                    />
                  ) : (
                    <img
                      src={filePreview}
                      alt="Status preview"
                      className="w-full h-32 object-cover rounded"
                    />
                  )}
                </div>
              )}

              {/* Status text */}
              <textarea
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
                placeholder="What's on your mind?"
                className={`w-full p-3 border rounded-lg mb-4 ${theme === "dark"
                    ? "bg-gray-700 text-white border-gray-600"
                    : "bg-white text-black border-gray-300"
                  }`}
                rows={3}
              />

              {/* File input */}
              <input
                type="file"
                accept="image/*,video/*"
                onChange={handleFileChange}
                className={`mb-4 ${theme === "dark"
                    ? "text-white"
                    : "text-black"
                  }`}
              />

              {selectedFile && (
                <p className="text-sm text-gray-500 mb-3">
                  Selected: {selectedFile.name}
                </p>
              )}

              {/* Modal buttons */}
              <div className="flex justify-end space-x-3">
                <button
                  onClick={handleCreateStatus}
                  disabled={
                    loading ||
                    (!newStatus.trim() && !selectedFile)
                  }
                  className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 disabled:opacity-50"
                >
                  {loading ? "Creating..." : "Create"}
                </button>

                <button
                  onClick={handleCloseCreateModal}
                  disabled={loading}
                  className="px-4 py-2 text-gray-500 hover:text-gray-700"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </motion.div>
    </Layout>
  );
};

export default Status;
