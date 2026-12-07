/*
const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
    {
        conversation: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Conversation",
            required: true
        },

        sender: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        receiver: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        content: {
            type: String,
            default: ""
        },

        imageOrVideoUrl: {
            type: String,
            default: ""
        },

        contentType: {
            type: String,
            enum: ["image", "video", "text"],
            default: "text",
            required: true
        },

        reactions: [
            {
                user: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: "User",
                    required: true
                },
                emoji: {
                    type: String,
                    required: true
                }
            }
        ],

        messageStatus: {
            type: String,
            enum: ["send", "sent", "delivered", "read"],
            default: "sent"
        }
    },
    {
        timestamps: true
    }
);

const Message = mongoose.model("Message", messageSchema);

module.exports = Message;
*/



const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
    conversation: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Conversation',
        required: true
    },
    sender: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    receiver: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    content: {
        type: String,
        default: ""
    },
    imageOrVideoUrl: {
        type: String,
        default: ""
    },
    contentType: {
        type: String,
        enum: ['image', 'video', 'text'],
        default: 'text'
    },
    reactions: [
        {
            user: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User"
            },
            emoji: String
        }
    ],

    messageStatus: {
        type: String,
        enum: ["send", "delivered", "read"],
        default: "send"
    },

}, { timestamps: true });

const Message = mongoose.model('Message', messageSchema);

module.exports = Message;
