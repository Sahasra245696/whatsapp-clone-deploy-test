
import axiosInstance from "./url.sevice";

const handleRequest = async (request) => {
    try {
        const response = await request;
        return response.data;
    } catch (error) {
        throw error;
    }
};

export const sendOtp = async (phoneNumber, phoneSuffix, email) =>{
    try {
        const response = await axiosInstance.post('/auth/send-otp',{phoneNumber, phoneSuffix, email});
        return response.data;
    } catch (error) {
        throw error.response? error.response.data : error.message;
    }
}

export const verifyOtp = async (phoneNumber, phoneSuffix,otp, email) =>{
    try {
        const response = await axiosInstance.post('/auth/verify-otp',{phoneNumber, phoneSuffix,otp, email});
        return response.data;
    } catch (error) {
        throw error.response? error.response.data : error.message;
    }
}


export const updateUserProfile = async (updatedData) => {
    try {
        const formData = new FormData();

        Object.entries(updatedData).forEach(([key, value]) => {
            if (value !== undefined && value !== null) {
                formData.append(key, value);
            }
        });

        const response = await axiosInstance.put(
            "/auth/update-profile",
            formData
        );

        return response.data;

    } catch (error) {
        console.error("UPDATE PROFILE API ERROR:", error);
        throw error;
    }
};


export const checkUserAuth = async () =>{
    try {
        const response = await axiosInstance.get('/auth/check-auth');
        if(response.data.status === 'success'){
            return {isAuthenticated: true , user:response?.data?.data}
        }else if(response.data.status === "error"){
            return {isAuthenticated: false}
        }
        return response.data;
    } catch (error) {
        throw error.response? error.response.data : error.message;
    }
}

export const logoutUser = async () =>{
    try {
        const response = await axiosInstance.get('/auth/logout');
        return response.data;
    } catch (error) {
        throw error.response? error.response.data : error.message;
    }
}

export const getAllUsers = async () =>{
    try {
        const response = await axiosInstance.get('/auth/users');
        return response.data;
    } catch (error) {
        throw error.response? error.response.data : error.message;
    }
}
