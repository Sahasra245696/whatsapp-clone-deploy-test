
const { uploadFileToCloudinary } = require("../config/cloudinaryConfig");
const Status = require("../models/Status");

// Consistent Express response format
const sendResponse = (res, statusCode, message, data = null) => {
    return res.status(statusCode).json({
        success: statusCode < 400,
        message,
        data
    });
};

// Create status
exports.createStatus = async (req, res) => {
    try {
        const userId = req.user?.userId;

        if (!userId) {
            return sendResponse(res, 401, "Unauthorized");
        }

        const { content, contentType } = req.body;
        const file = req.file;

        let mediaUrl = "";
        let finalContentType = contentType || "text";

        // Upload image or video
        if (file) {
            if (
                !file.mimetype.startsWith("image/") &&
                !file.mimetype.startsWith("video/")
            ) {
                return sendResponse(res, 400, "Unsupported file type");
            }

            const uploadFile = await uploadFileToCloudinary(file);

            if (!uploadFile?.secure_url) {
                return sendResponse(res, 400, "Failed to upload media");
            }

            mediaUrl = uploadFile.secure_url;

            finalContentType = file.mimetype.startsWith("image/")
                ? "image"
                : "video";
        } else if (!content?.trim()) {
            return sendResponse(res, 400, "Status content is required");
        }

        const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

        const status = new Status({
            user: userId,
            content: content?.trim() || "",
            contentType: finalContentType,
            imageOrVideoUrl: mediaUrl,
            viewers: [],
            expiresAt
        });

        await status.save();

        const populatedStatus = await Status.findById(status._id)
            .populate("user", "username profilePicture")
            .populate("viewers", "username profilePicture");

        // Notify connected users
        if (req.io && req.socketUserMap) {
            for (const [connectedUserId, socketId] of req.socketUserMap) {
                if (connectedUserId.toString() !== userId.toString()) {
                    req.io.to(socketId).emit("new_status", populatedStatus);
                }
            }
        }

        return sendResponse(
            res,
            201,
            "Status created successfully",
            populatedStatus
        );

    } catch (error) {
        console.error("Create status error:", error);
        return sendResponse(res, 500, "Internal server error");
    }
};


// Get all unexpired statuses
exports.getStatuses = async (req, res) => {
    try {
        const statuses = await Status.find({
            expiresAt: { $gt: new Date() }
        })
            .populate("user", "username profilePicture")
            .populate("viewers", "username profilePicture")
            .sort({ createdAt: -1 });

        return sendResponse(
            res,
            200,
            "Statuses retrieved successfully",
            statuses
        );

    } catch (error) {
        console.error("Get statuses error:", error);
        return sendResponse(res, 500, "Internal server error");
    }
};


// View a status
exports.viewStatus = async (req, res) => {
    try {
        const { statusId } = req.params;
        const userId = req.user?.userId;

        if (!userId) {
            return sendResponse(res, 401, "Unauthorized");
        }

        const status = await Status.findById(statusId);

        if (!status) {
            return sendResponse(res, 404, "Status not found");
        }

        // Check expiry
        if (status.expiresAt <= new Date()) {
            return sendResponse(res, 404, "Status has expired");
        }

        // Prevent users from viewing their own status
        if (status.user.toString() === userId.toString()) {
            return sendResponse(res, 200, "You cannot view your own status");
        }

        // Check whether this user has already viewed the status
        const alreadyViewed = status.viewers.some(
            viewerId => viewerId.toString() === userId.toString()
        );

        if (alreadyViewed) {
            return sendResponse(res, 200, "Status already viewed");
        }

        // Add viewer
        status.viewers.push(userId);
        await status.save();

        const updatedStatus = await Status.findById(statusId)
            .populate("user", "username profilePicture")
            .populate("viewers", "username profilePicture");

        // Notify status owner
        if (req.io && req.socketUserMap) {
            const statusOwnerSocketId = req.socketUserMap.get(
                status.user.toString()
            );

            if (statusOwnerSocketId) {
                req.io.to(statusOwnerSocketId).emit("status_viewed", {
                    statusId,
                    viewerId: userId,
                    totalViewers: updatedStatus.viewers.length,
                    viewers: updatedStatus.viewers
                });
            }
        }

        return sendResponse(
            res,
            200,
            "Status viewed successfully",
            updatedStatus
        );

    } catch (error) {
        console.error("View status error:", error);
        return sendResponse(res, 500, "Internal server error");
    }
};


// Delete a status
exports.deleteStatus = async (req, res) => {
    try {
        const { statusId } = req.params;
        const userId = req.user?.userId;

        if (!userId) {
            return sendResponse(res, 401, "Unauthorized");
        }

        const status = await Status.findById(statusId);

        if (!status) {
            return sendResponse(res, 404, "Status not found");
        }

        // Only the owner can delete their status
        if (status.user.toString() !== userId.toString()) {
            return sendResponse(
                res,
                403,
                "Not authorized to delete this status"
            );
        }

        await status.deleteOne();

        // Notify connected users
        if (req.io && req.socketUserMap) {
            for (const [connectedUserId, socketId] of req.socketUserMap) {
                if (connectedUserId.toString() !== userId.toString()) {
                    req.io.to(socketId).emit("status_deleted", statusId);
                }
            }
        }

        return sendResponse(
            res,
            200,
            "Status deleted successfully"
        );

    } catch (error) {
        console.error("Delete status error:", error);
        return sendResponse(res, 500, "Internal server error");
    }
};
