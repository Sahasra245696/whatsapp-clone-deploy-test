
const jwt = require("jsonwebtoken");
const response = require("../utils/responseHandler");

const authMiddleware = (req, res, next) => {
   // const authToken = req.cookies?.auth_token;

   //   if (!authToken) {
   //     return response(
   //         res,
   //         401,
   //         "Authorization token missing. Please log in."
   //     );
   //   }

   const authHeader  = req.headers[`authorization`];

   if(!authHeader || !authHeader.startsWith('Bearer')){
    return response(res , 401 , 'authorization token missing. please provide token')
   }

   const token = authHeader.split(' ')[1];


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

        req.user = decoded;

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

module.exports = authMiddleware;
