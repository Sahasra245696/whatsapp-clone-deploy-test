
const jwt = require("jsonwebtoken");
const response = require("../utils/responseHandler");

const socketMiddleware = (socket, next) => {


   const token = socket.handshake.auth?.token || socket.handshake.headers['authorization']?.split(' ')[1];

   if(token){
    return next(new Error('authorization token missing. please provide token'))
   }


    if (!process.env.JWT_SECRET) {
        console.error("JWT_SECRET is missing from environment variables");

        return response(
            res,
            500,
            "Internal server error"
        );
    }

    try {
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        socket.user = decoded;

        next();
    } catch (error) {
        console.error("Authentication error:", error.message);

        return response(
            res,
            401,
            "Invalid token or expired"
        );
    }
};

module.exports = socketMiddleware;
