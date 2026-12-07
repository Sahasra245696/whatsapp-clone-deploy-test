
import React, { useEffect, useState } from "react";
import useUserStore from "../store/useUserStore";
import useThemeStore from "../store/themeStore";
import { updateUserProfile } from "../services/user.services";
import { toast } from "react-toastify";
import Layout from "./Layout";
import { motion } from "framer-motion";

import {
  FaCheck,
  FaPencilAlt,
  FaSmile,
  FaCamera
} from "react-icons/fa";

import { MdCancel } from "react-icons/md";
import EmojiPicker from "emoji-picker-react";

const UserDetails = () => {
  const { user } = useUserStore();
  const { theme } = useThemeStore();

  const [name, setName] = useState("");
  const [about, setAbout] = useState("");

  const [profilePicture, setProfilePicture] = useState(null);
  const [preview, setPreview] = useState(null);

  const [isEditingName, setIsEditingName] = useState(false);
  const [isEditingAbout, setIsEditingAbout] = useState(false);

  const [showNameEmoji, setShowNameEmoji] = useState(false);
  const [showAboutEmoji, setShowAboutEmoji] = useState(false);

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.username || "");
      setAbout(user.about || "");
    }
  }, [user]);

  // Select profile picture
  const handleImageChange = (e) => {
    const file = e.target.files[0];

    if (file) {
      setProfilePicture(file);
      setPreview(URL.createObjectURL(file));
    }
  };

  // Save changes when green tick is clicked

  const handleSave = async (field) => {
    try {
      setLoading(true);

      const updatedData = {};

      if (field === "name") {
        updatedData.username = name.trim();
      } else if (field === "about") {
        updatedData.about = about;
      } else if (field === "profile") {
        if (!profilePicture) {
          toast.error("Please select a profile picture");
          return;
        }

        updatedData.media = profilePicture;
      }

      const response = await updateUserProfile(updatedData);

      console.log("PROFILE UPDATE RESPONSE:", response);

      // Extract updated user from backend response
      const updatedUser =
        response?.data?.data ??
        response?.data ??
        response?.user;

      // Update the displayed name immediately
      if (field === "name") {
        setName(updatedData.username);
      }

      if (field === "about") {
        setAbout(updatedData.about);
      }

      // Update Zustand store
      const currentUser = useUserStore.getState().user;

      const userChanges = {
        ...(updatedUser && typeof updatedUser === "object"
          ? updatedUser
          : {}),
      };

      if (field === "name") {
        userChanges.username = updatedData.username;
      }

      if (field === "about") {
        userChanges.about = updatedData.about;
      }

      useUserStore.getState().setUser({
        ...currentUser,
        ...userChanges
      });

      setIsEditingName(false);
      setIsEditingAbout(false);
      setShowNameEmoji(false);
      setShowAboutEmoji(false);

      if (preview) {
        URL.revokeObjectURL(preview);
      }

      setProfilePicture(null);
      setPreview(null);

      toast.success("Profile updated successfully");

    } catch (error) {
      console.error("PROFILE UPDATE ERROR:", error);

      toast.error(
        error.response?.data?.message ||
        error.message ||
        "Failed to update profile"
      );

    } finally {
      setLoading(false);
    }
  };

  // Cancel profile picture selection
  const handleDiscard = () => {
    if (preview) {
      URL.revokeObjectURL(preview);
    }

    setProfilePicture(null);
    setPreview(null);
  };

  // Emoji selection
  const handleEmojiSelect = (emoji, field) => {
    if (field === "name") {
      setName((prev) => prev + emoji.emoji);
      setShowNameEmoji(false);
    } else {
      setAbout((prev) => prev + emoji.emoji);
      setShowAboutEmoji(false);
    }
  };

  return (
    <Layout>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
        className={`w-full min-h-screen flex border-r ${theme === "dark"
            ? "bg-[rgb(17,27,33)] border-gray-600 text-white"
            : "bg-gray-100 border-gray-200 text-black"
          }`}
      >
        <div className="w-full rounded-lg p-6">

          <div className="flex items-center mb-6">
            <h1 className="text-2xl font-bold">
              Profile
            </h1>
          </div>

          <div className="space-y-6">

            {/* Profile Picture */}
            <div className="flex flex-col items-center">
              <div className="relative group">

                <img
                  src={
                    preview ||
                    user?.profilePicture ||
                    "/default-avatar.png"
                  }
                  alt="profile picture"
                  className="w-52 h-52 rounded-full mb-2 object-cover"
                />

                <label
                  htmlFor="profileUpload"
                  className="absolute inset-0 bg-black bg-opacity-50 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                >
                  <div className="text-white text-center">
                    <FaCamera className="h-8 w-8 mx-auto mb-2" />
                    <span className="text-sm">
                      Change
                    </span>
                  </div>

                  <input
                    type="file"
                    id="profileUpload"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                  />
                </label>
              </div>

              {preview && (
                <div className="flex justify-center gap-4 mt-4">

                  <button
                    type="button"
                    onClick={() => handleSave("profile")}
                    disabled={loading}
                    className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded"
                  >
                    {loading ? "Saving..." : "Change"}
                  </button>

                  <button
                    type="button"
                    onClick={handleDiscard}
                    className="bg-gray-400 hover:bg-gray-500 text-white px-4 py-2 rounded"
                  >
                    Discard
                  </button>

                </div>
              )}
            </div>

            {/* Name */}
            <div
              className={`relative p-4 ${theme === "dark"
                  ? "bg-gray-800"
                  : "bg-white"
                } shadow-sm rounded-lg`}
            >
              <label
                htmlFor="name"
                className="block text-sm font-medium mb-1 text-gray-500 text-start"
              >
                Your Name
              </label>

              <div className="flex items-center">

                {isEditingName ? (
                  <input
                    id="name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={`px-3 py-1 w-full border rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 ${theme === "dark"
                        ? "bg-gray-700 text-white"
                        : "bg-white text-black"
                      }`}
                  />
                ) : (
                  <span className="w-full px-3 py-2">
                    {name}
                  </span>
                )}

                {isEditingName ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleSave("name")}
                      disabled={loading}
                      className="ml-2"
                    >
                      <FaCheck className="h-5 w-5 text-green-500" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowNameEmoji(!showNameEmoji)}
                      className="ml-2"
                    >
                      <FaSmile className="h-5 w-5 text-yellow-500" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setName(user?.username || "");
                        setIsEditingName(false);
                        setShowNameEmoji(false);
                      }}
                      className="ml-2"
                    >
                      <MdCancel className="h-5 w-5 text-gray-500" />
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsEditingName(true)}
                    className="ml-2"
                  >
                    <FaPencilAlt className="h-5 w-5 text-gray-500" />
                  </button>
                )}
              </div>

              {showNameEmoji && (
                <div className="absolute z-10 -top-80">
                  <EmojiPicker
                    onEmojiClick={(emoji) =>
                      handleEmojiSelect(emoji, "name")
                    }
                  />
                </div>
              )}
            </div>

            {/* About */}
            <div
              className={`relative p-4 ${theme === "dark"
                  ? "bg-gray-800"
                  : "bg-white"
                } shadow-sm rounded-lg`}
            >
              <label
                htmlFor="about"
                className="block text-sm font-medium mb-1 text-gray-500 text-start"
              >
                About
              </label>

              <div className="flex items-center">

                {isEditingAbout ? (
                  <input
                    id="about"
                    type="text"
                    value={about}
                    onChange={(e) => setAbout(e.target.value)}
                    className={`px-3 py-1 w-full border rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 ${theme === "dark"
                        ? "bg-gray-700 text-white"
                        : "bg-white text-black"
                      }`}
                  />
                ) : (
                  <span className="w-full px-3 py-2">
                    {about}
                  </span>
                )}

                {isEditingAbout ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleSave("about")}
                      disabled={loading}
                      className="ml-2"
                    >
                      <FaCheck className="h-5 w-5 text-green-500" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowAboutEmoji(!showAboutEmoji)}
                      className="ml-2"
                    >
                      <FaSmile className="h-5 w-5 text-yellow-500" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setAbout(user?.about || "");
                        setIsEditingAbout(false);
                        setShowAboutEmoji(false);
                      }}
                      className="ml-2"
                    >
                      <MdCancel className="h-5 w-5 text-gray-500" />
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsEditingAbout(true)}
                    className="ml-2"
                  >
                    <FaPencilAlt className="h-5 w-5 text-gray-500" />
                  </button>
                )}
              </div>

              {showAboutEmoji && (
                <div className="absolute z-10 -top-80">
                  <EmojiPicker
                    onEmojiClick={(emoji) =>
                      handleEmojiSelect(emoji, "about")
                    }
                  />
                </div>
              )}
            </div>

          </div>
        </div>
      </motion.div>
    </Layout>
  );
};

export default UserDetails;
