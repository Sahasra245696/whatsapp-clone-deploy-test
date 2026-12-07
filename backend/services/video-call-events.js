
const handleVideoCallEvent = (socket, io, onlinUsers) => {

    // Get socket ID using a consistent user ID format
    const getSocketId = (userId) => {
        if (!userId) return null;
        return onlinUsers.get(String(userId));
    };



    socket.on("initiate_call", ({
        callerId,
        receiverId,
        callType,
        callerInfo
    }) => {

        const authenticatedCallerId = socket.userId
            ? String(socket.userId)
            : String(callerId);

        if (
            socket.userId &&
            String(callerId) !== String(socket.userId)
        ) {
            console.error("Caller ID does not match authenticated user");
            socket.emit("call_failed", {
                reason: "Unauthorized caller"
            });
            return;
        }

        const receiverSocketId = getSocketId(receiverId);

        if (!receiverSocketId) {
            console.log(`Server: Receiver ${receiverId} is offline`);

            socket.emit("call_failed", {
                reason: "User is offline"
            });

            return;
        }

        const callId = `${authenticatedCallerId}-${receiverId}-${Date.now()}`;

        io.to(receiverSocketId).emit("incoming_call", {
            callerId: authenticatedCallerId,
            callerName: callerInfo?.username,
            callerAvatar: callerInfo?.profilePicture,
            callId,
            callType
        });

        console.log(`Call initiated: ${authenticatedCallerId} -> ${receiverId}`);
    });



    socket.on("accept_call", ({
        callerId,
        callId,
        receiverInfo
    }) => {

        const callerSocketId = getSocketId(callerId);

        if (!callerSocketId) {
            console.log(`Server: Caller ${callerId} not found`);

            socket.emit("call_failed", {
                reason: "Caller is no longer online"
            });

            return;
        }

        io.to(callerSocketId).emit("call_accepted", {
            callerName: receiverInfo?.username,
            callerAvatar: receiverInfo?.profilePicture,
            callId
        });

        console.log(`Call accepted: ${callId}`);
    });


    socket.on("reject_call", ({ callerId, callId }) => {

        const callerSocketId = getSocketId(callerId);

        if (callerSocketId) {
            io.to(callerSocketId).emit("call_rejected", {
                callId
            });

            console.log(`Call rejected: ${callId}`);
        }
    });



    socket.on("end_call", ({ callId, participantId }) => {

        const participantSocketId = getSocketId(participantId);

        if (participantSocketId) {
            io.to(participantSocketId).emit("call_ended", {
                callId
            });

            console.log(`Call ended: ${callId}`);
        }
    });


    socket.on("webrtc_offer", ({
        offer,
        receiverId,
        callId
    }) => {

        const receiverSocketId = getSocketId(receiverId);

        if (!receiverSocketId) {
            console.log(`Server: Receiver ${receiverId} not found for offer`);

            socket.emit("call_failed", {
                reason: "Receiver is offline"
            });

            return;
        }

        io.to(receiverSocketId).emit("webrtc_offer", {
            offer,
            senderId: socket.userId,
            callId
        });

        console.log(`Server: WebRTC offer forwarded to ${receiverId}`);
    });



    socket.on("webrtc_answer", ({
        answer,
        receiverId,
        callId
    }) => {

        const receiverSocketId = getSocketId(receiverId);

        if (!receiverSocketId) {
            console.log(`Server: Receiver ${receiverId} not found for answer`);
            return;
        }

        io.to(receiverSocketId).emit("webrtc_answer", {
            answer,
            senderId: socket.userId,
            callId
        });

        console.log(`Server: WebRTC answer forwarded to ${receiverId}`);
    });


    socket.on("webrtc_ice_candidate", ({
        candidate,
        receiverId,
        callId
    }) => {

        const receiverSocketId = getSocketId(receiverId);

        if (!receiverSocketId) {
            console.log(`Server: Receiver ${receiverId} not found for ICE candidate`);
            return;
        }

        io.to(receiverSocketId).emit("webrtc_ice_candidate", {
            candidate,
            senderId: socket.userId,
            callId
        });

    });


    console.log(`Video call socket handlers registered: ${socket.id}`);

};


module.exports = handleVideoCallEvent;
