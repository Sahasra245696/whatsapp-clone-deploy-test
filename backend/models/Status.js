
const mongoose = require("mongoose");

const statusSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        content: {
            type: String,
            default: ""
        },

        contentType: {
            type: String,
            enum: ["image", "video", "text"],
            default: "text"
        },

        imageOrVideoUrl: {
            type: String,
            default: ""
        },

        viewers: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User"
            }
        ],

        expiresAt: {
            type: Date,
            required: true,
            index: {
                expires: 0
            }
        }
    },
    {
        timestamps: true
    }
);

// Create Status model
const Status = mongoose.model("Status", statusSchema);

module.exports = Status;
