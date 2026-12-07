/*
const User = require("../models/User");
const sendOtpToEmail = require("../services/emailService");
const otpGenerate = require("../utils/otpGenerator");
const response = require("../utils/responseHandler");
const twilioServices = require("../services/twilloService");
const generateToken = require("../utils/generateToken");
const { uploadFileToCloudinary } = require("../config/cloudinaryConfig");
const Conversation = require("../models/Conversation");

// Send OTP
const sendOpt = async (req, res) => {
    const { phoneNumber, phoneSuffix, email } = req.body;

    try {
        if (email) {
            const otp = otpGenerate();
            const expiry = new Date(Date.now() + 5 * 60 * 1000);

            let user = await User.findOne({ email });

            if (!user) {
                user = new User({ email });
            }

            user.emailOtp = otp;
            user.emailOtpExpiry = expiry;

            await user.save();
            await sendOtpToEmail(email, otp);

            return response(res, 200, "OTP sent to your email", email);
        }

        if (!phoneNumber || !phoneSuffix) {
            return response(
                res,
                400,
                "Phone number and phone suffix are required"
            );
        }

        const fullPhoneNumber = `${phoneSuffix}${phoneNumber}`;

        let user = await User.findOne({ phoneNumber, phoneSuffix });

        if (!user) {
            user = new User({ phoneNumber, phoneSuffix });
       
        }
               await user.save();
        await twilioServices.sendOtpToPhoneNumber(fullPhoneNumber);

        return response(res, 200, "OTP sent successfully");
    } catch (error) {
        console.error("Send OTP error:", error);
        return response(res, 500, "Internal server error");
    }
};

// Verify OTP
const verifyOtp = async (req, res) => {
    const { phoneNumber, phoneSuffix, email, otp } = req.body;

    try {
        if (!otp) {
            return response(res, 400, "OTP is required");
        }

        let user;

        if (email) {
            user = await User.findOne({ email });

            if (!user) {
                return response(res, 404, "User not found");
            }

            const now = new Date();

            if (
                !user.emailOtp ||
                String(user.emailOtp) !== String(otp) ||
                !user.emailOtpExpiry ||
                now > new Date(user.emailOtpExpiry)
            ) {
                return response(res, 400, "Invalid or expired OTP");
            }

            user.isVerified = true;
            user.emailOtp = null;
            user.emailOtpExpiry = null;

            await user.save();
        } else {
            if (!phoneNumber || !phoneSuffix) {
                return response(
                    res,
                    400,
                    "Phone number and phone suffix are required"
                );
            }

            const fullPhoneNumber = `${phoneSuffix}${phoneNumber}`;

            user = await User.findOne({ phoneNumber, phoneSuffix });

            if (!user) {
                return response(res, 404, "User not found");
            }

            const result = await twilioServices.verifyOtp(
                fullPhoneNumber,
                otp
            );

            if (!result || result.status !== "approved") {
                return response(res, 400, "Invalid OTP");
            }

            user.isVerified = true;
            await user.save();
        }

        const token = generateToken(user._id);

        res.cookie("auth_token", token, {
            httpOnly: true,
            maxAge: 1000 * 60 * 60 * 24 * 365,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax"
        });

        return response(res, 200, "OTP verified successfully", {
            token,
            user
        });
    } catch (error) {
        console.error("Verify OTP error:", error);
        return response(res, 500, "Internal server error");
    }
};

// Update profile
const updateProfile = async (req, res) => {
    const { username, agreed, about } = req.body;

    try {
        const userId = req.user?.userId;

        if (!userId) {
            return response(res, 401, "Unauthorized");
        }

        const user = await User.findById(userId);

        if (!user) {
            return response(res, 404, "User not found");
        }

        const file = req.file;

        if (file) {
            const uploadResult = await uploadFileToCloudinary(file);

            if (!uploadResult?.secure_url) {
                return response(res, 400, "Failed to upload profile picture");
            }

            user.profilePicture = uploadResult.secure_url;
        } else if (req.body.profilePicture) {
            user.profilePicture = req.body.profilePicture;
        }

        if (username !== undefined) {
            user.username = username;
        }

        if (agreed !== undefined) {
            user.agreed = agreed;
        }

        if (about !== undefined) {
            user.about = about;
        }

        await user.save();

        return response(
            res,
            200,
            "User profile updated successfully",
            user
        );
    } catch (error) {
        console.error("Update profile error:", error);
        return response(res, 500, "Internal server error");
    }
};

// Logout
const logout = async (req, res) => {
    try {
        res.clearCookie("auth_token", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax"
        });

        return response(res, 200, "User logged out successfully");
    } catch (error) {
        console.error("Logout error:", error);
        return response(res, 500, "Internal server error");
    }
};

// Check authentication
const checkAuthentication = async (req, res) => {
    try {
        const userId = req.user?.userId;

        if (!userId) {
            return response(
                res,
                401,
                "Unauthorized. Please log in before accessing the app."
            );
        }

        const user = await User.findById(userId);

        if (!user) {
            return response(res, 404, "User not found");
        }

        return response(res, 200, "Welcome to WhatsApp", user);
    } catch (error) {
        console.error("Check authentication error:", error);
        return response(res, 500, "Internal server error");
    }
};

// Get all users
const getAllUsers = async (req, res) => {
    try {
        const loggedInUser = req.user?.userId;

        if (!loggedInUser) {
            return response(res, 401, "Unauthorized");
        }

        const users = await User.find({
            _id: { $ne: loggedInUser }
        })
            .select(
                "username profilePicture lastSeen isOnline about phoneNumber phoneSuffix"
            )
            .lean();

        const usersWithConversation = await Promise.all(
            users.map(async (user) => {
                const conversation = await Conversation.findOne({
                    participants: {
                        $all: [loggedInUser, user._id]
                    }
                })
                    .populate({
                        path: "lastMessage",
                        select: "content createdAt sender receiver"
                    })
                    .lean();

                return {
                    ...user,
                    conversation: conversation || null
                };
            })
        );

        return response(
            res,
            200,
            "Users retrieved successfully",
            usersWithConversation
        );
    } catch (error) {
        console.error("Get all users error:", error);
        return response(res, 500, "Internal server error");
    }
};

module.exports = {
    sendOpt,
    verifyOtp,
    updateProfile,
    logout,
    checkAuthentication,
    getAllUsers
};
*/

const User = require("../models/User");
const sendOtpToEmail = require("../services/emailService");
const otpGenerate = require("../utils/otpGenerator");
const { response } = require("../utils/responseHandler");
const twilioServices = require("../services/twilloService");
const generateToken = require("../utils/generateToken");
const { uploadFileToCloudinary } = require("../config/cloudinaryConfig");
const Conversation = require("../models/Conversation");

// Send OTP

const sendOpt = async (req, res) => {
    const { phoneNumber, phoneSuffix, email } = req.body;

    try {
        console.log("1. Send OTP request received");

        if (email) {
            console.log("2. Email received:", email);

            const otp = otpGenerate();
            const expiry = new Date(Date.now() + 5 * 60 * 1000);

            let user = await User.findOne({ email });
            console.log("3. User lookup completed");

            if (!user) {
                user = new User({ email });
            }

            user.emailOtp = otp;
            user.emailOtpExpiry = expiry;

            await user.save();
            console.log("4. User saved successfully");

            await sendOtpToEmail(email, otp);
            console.log("5. Email sent successfully");

            return response(res, 200, "OTP sent to your email", email);
        }

        if (!phoneNumber || !phoneSuffix) {
            return response(res, 400, "Phone number and phone suffix are required");
        }

        const fullPhoneNumber = `${phoneSuffix}${phoneNumber}`;

        let user = await User.findOne({ phoneNumber, phoneSuffix });

        if (!user) {
            user = new User({ phoneNumber, phoneSuffix });
        }

        await twilioServices.sendOtpToPhoneNumber(fullPhoneNumber);
        await user.save();

        return response(res, 200, "OTP sent successfully");

    } catch (error) {
        console.error("Send OTP error:", error);
        return response(res, 500, "Internal server error");
    }
};


//verify otp 

const verifyOtp = async (req, res) => {
    const { phoneNumber, phoneSuffix, email, otp } = req.body;

    try {
        let user;

        if (email) {
            user = await User.findOne({ email });

            if (!user) {
                return response(res, 404, "User not found");
            }

            const now = new Date();

            if (
                !user.emailOtp ||
                String(user.emailOtp) !== String(otp) ||
                now > new Date(user.emailOtpExpiry)
            ) {
                return response(res, 400, "Invalid or Expired Otp");
            }

            user.isVerified = true;
            user.emailOtp = null;
            user.emailOtpExpiry = null;
            await user.save();
        } else {
            if (!phoneNumber || !phoneSuffix) {
                return response(res, 400, "Phone number and phone suffix are required");
            }

            const fullPhoneNumber = `${phoneSuffix}${phoneNumber}`;

            user = await User.findOne({ phoneNumber, phoneSuffix });

            if (!user) {
                return response(res, 404, "User not found");
            }

            const result = await twilioServices.verifyOtp(fullPhoneNumber, otp);

            if (result.status !== "approved") {
                return response(res, 400, "Invalid Otp");
            }

            user.isVerified = true;
            await user.save();
        }

        const token = generateToken(user?._id);

        res.cookie("auth_token", token, {
            httpOnly: true,
            maxAge: 1000 * 60 * 60 * 24 * 365
        });

        return response(res, 200, "otp verified successfully", {
            token,
            user
        });

    } catch (error) {
        console.error("Verify OTP error:", error);
        return response(res, 500, "Internal server error");
    }
};


const updateProfile = async(req , res) => {
    const {username , agreed , about } = req.body;
    const userId = req.user.userId;
    try {
        const user = await User.findById(userId);
        const file = req.file;
        if(file){
            const uploadResult = await uploadFileToCloudinary(file);
            console.log(uploadResult);
            user.profilePicture = uploadResult?.secure_url
        }else if(req.body.profilePicture){
            user.profilePicture = req.body.profilePicture;
        }

        if(username)  user.username = username;
        if(agreed) user.agreed = agreed;
        if(about) user.about = about;
        await user.save();

        return response(res , 200 , "user profile updated successfully" , user)
    } catch (error) {
        console.error(error);
        return response(res , 500 , "Internal Server error");
    }
}

const logout = (req , res) => {
    try {
        res.cookie("auth_token" , "" , {expires: new  Date(0)});
        return response(res , 200 , "User logout succesfully")
    } catch (error) {
        console.error(error);
        return response(res , 500 , "Internal server error");
    }
}

const checkAuthenticated =async(req , res) => {
    try {
        const userId = req.user.userId;
        if(!userId){
            return response(res , 404 , "UnAuthorized , please login to acces our app");
        }
        const user = await User.findById(userId);
        if(!user){
            return response(res , 404 , "User Not Found")
        }
        return response(res , 200 , "User retrived and allowed to user whatsapp" , user);
    } catch (error) {
        console.error(error);
        return response(res , 500 , "Internal server error")
    }
}

const  getAllUsers = async(req , res) => {
    const loggedInUser = req.user.userId;
    try {
        const  users = await User.find({_id: {$ne:loggedInUser}}).select(
            "username profilePicture lastSeen isOnline about phoneNumber phoneSuffix"
        ).lean();

        const usersWithConversation = await Promise.all(
            users.map(async(user) => {
                const conversation = await Conversation.findOne({
                    participants: {$all : [loggedInUser  , user?._id]}
                }).populate({
                    path:"lastMessage",
                    select: "content createdAt sender receiver"
                }).lean();

                return {
                    ...user,
                    conversation: conversation || null
                }
            })
        );
        return response(res , 200 , "Uses retrived successfully" , usersWithConversation)
    } catch (error) {
        console.error(error);
        return response(res , 500 , "Internal server error"); 
    }
}

module.exports = {
    sendOpt,
    verifyOtp,
    updateProfile,
    logout,
    checkAuthenticated,
    getAllUsers
}