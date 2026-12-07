/*
const twilio = require("twilio");

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const serviceSid = process.env.TWILIO_SERVICE_SID;

// Validate configuration before creating the Twilio client
if (!accountSid || !accountSid.startsWith("AC")) {
    throw new Error(
        "Invalid TWILIO_ACCOUNT_SID. Check your backend .env file."
    );
}

if (!authToken) {
    throw new Error("Missing TWILIO_AUTH_TOKEN in .env");
}

if (!serviceSid || !serviceSid.startsWith("VA")) {
    throw new Error(
        "Invalid TWILIO_SERVICE_SID. Add your Twilio Verify Service SID."
    );
}

const client = twilio(accountSid, authToken);

// Send OTP to phone number
const sendOtpToPhoneNumber = async (phoneNumber) => {
    try {
        if (!phoneNumber) {
            throw new Error("Phone number is required");
        }

        const response = await client.verify.v2
            .services(serviceSid)
            .verifications.create({
                to: phoneNumber,
                channel: "sms"
            });

        console.log("OTP request status:", response.status);

        return response;
    } catch (error) {
        console.error("Error sending OTP:", error.message);
        throw error;
    }
};

// Verify OTP
const verifyOtp = async (phoneNumber, otp) => {
    try {
        if (!phoneNumber || !otp) {
            throw new Error("Phone number and OTP are required");
        }

        const response = await client.verify.v2
            .services(serviceSid)
            .verificationChecks.create({
                to: phoneNumber,
                code: otp
            });

        console.log("OTP verification status:", response.status);

        return response;
    } catch (error) {
        console.error("Error verifying OTP:", error.message);
        throw error;
    }
};

module.exports = {
    sendOtpToPhoneNumber,
    verifyOtp
};
*/

const twilio = require("twilio");

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const serviceSid = process.env.TWILIO_SERVICE_SID;

const client = twilio(accountSid, authToken);

const sendOtpToPhoneNumber = async (phoneNumber) => {
    try {
        console.log("Sending OTP to this number:", phoneNumber);

        if (!phoneNumber) {
            throw new Error("Phone number is required");
        }

        const response = await client.verify.v2.services(serviceSid).verifications.create({
            to: phoneNumber,
            channel: 'sms'
        });

        console.log("OTP response:", response.status);

        return response;

    } catch (error) {
        console.error(error);
        throw new Error('Failed to send OTP');
    }
};

const verifyOtp = async (phoneNumber, otp) => {
    try {
        console.log("Verifying OTP for:", phoneNumber);

        const response = await client.verify.v2.services(serviceSid).verificationChecks.create({
            to: phoneNumber,
            code: otp
        });

        console.log("OTP verification response:", response.status);

        return response;

    } catch (error) {
        console.error(error);
        throw new Error('OTP verification failed');
    }
};

module.exports = {
    sendOtpToPhoneNumber,
    verifyOtp
};
