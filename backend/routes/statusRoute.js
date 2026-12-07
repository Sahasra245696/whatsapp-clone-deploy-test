
const express = require("express");

const statusController = require("../controllers/statusController");
const authMiddleware = require("../middleware/authMiddleware");
const { multerMiddleware } = require("../config/cloudinaryConfig");

const router = express.Router();

// Create a status
router.post(
    "/",
    authMiddleware,
    multerMiddleware,
    statusController.createStatus
);

// Get all statuses
router.get(
    "/",
    authMiddleware,
    statusController.getStatuses
);

// View a status
router.put(
    "/:statusId/view",
    authMiddleware,
    statusController.viewStatus
);

// Delete a status
router.delete(
    "/:statusId",
    authMiddleware,
    statusController.deleteStatus
);

module.exports = router;
