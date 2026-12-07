
import React, { useEffect, useMemo, useRef } from "react";

import useVideoCallStore from "../../store/videoCallStore";
import useUserStore from "../../store/useUserStore";
import useThemeStore from "../../store/themeStore";

import {
    FaMicrophone,
    FaMicrophoneSlash,
    FaPhoneSlash,
    FaVideo,
    FaXmark
} from "react-icons/fa6";

const VideoCallModal = ({ socket }) => {

    const localVideoRef = useRef(null);
    const remoteVideoRef = useRef(null);

    const {
        currentCall,
        incomingCall,
        isCallActive,
        callType,
        localStream,
        remoteStream,
        isVideoEnabled,
        peerConnection,
        isAudioEnabled,
        isCallModalOpen,
        callStatus,

        setCurrentCall,
        endCall,
        setCallStatus,
        setCallActive,
        setLocalStream,
        setRemoteStream,
        setPeerConnection,
        addIceCandidate,
        processQueuedIceCandidates,
        toggleVideo,
        toggleAudio,
        clearIncomingCall
    } = useVideoCallStore();

    const { user } = useUserStore();
    const { theme } = useThemeStore();

    // WebRTC configuration
    const rtcConfiguration = {
        iceServers: [
            {
                urls: "stun:stun.l.google.com:19302"
            },
            {
                urls: "stun:stun1.l.google.com:19302"
            },
            {
                urls: "stun:stun2.l.google.com:19302"
            }
        ]
    };

    // Display participant information
    const displayInfo = useMemo(() => {

        if (incomingCall && !isCallActive) {
            return {
                name: incomingCall.callerName,
                avatar: incomingCall.callerAvatar
            };
        }

        if (currentCall) {
            return {
                name: currentCall.participantName,
                avatar: currentCall.participantAvatar
            };
        }

        return null;

    }, [incomingCall, currentCall, isCallActive]);


    // Detect connection
    useEffect(() => {

        if (peerConnection && remoteStream) {
            console.log("Peer connection and remote stream available");

            setCallStatus("connected");
            setCallActive(true);
        }

    }, [peerConnection, remoteStream, setCallStatus, setCallActive]);


    // Attach local video stream
    useEffect(() => {

        if (localStream && localVideoRef.current) {
            localVideoRef.current.srcObject = localStream;
        }

    }, [localStream]);


    // Attach remote video stream
    useEffect(() => {

        if (remoteStream && remoteVideoRef.current) {
            remoteVideoRef.current.srcObject = remoteStream;
        }

    }, [remoteStream]);


    // Initialize media
    const initializeMedia = async (video = true) => {

        try {

            const stream = await navigator.mediaDevices.getUserMedia({
                video: video
                    ? { width: 640, height: 480 }
                    : false,
                audio: true
            });

            setLocalStream(stream);

            return stream;

        } catch (error) {

            console.error("Media error:", error);
            throw error;
        }
    };


    // Create peer connection
    const createPeerConnection = (stream, role) => {

        const pc = new RTCPeerConnection(rtcConfiguration);

        // Add local audio and video tracks
        if (stream) {

            stream.getTracks().forEach((track) => {

                console.log(
                    `${role} adding ${track.kind} track`,
                    track.id.slice(0, 8)
                );

                pc.addTrack(track, stream);
            });
        }


        // ICE candidate handling
        pc.onicecandidate = (event) => {

            if (event.candidate && socket) {

                const participantId =
                    currentCall?.participantId ||
                    incomingCall?.callerId;

                const callId =
                    currentCall?.callId ||
                    incomingCall?.callId;

                if (participantId && callId) {

                    socket.emit("webrtc_ice_candidate", {
                        candidate: event.candidate,
                        receiverId: participantId,
                        callId
                    });
                }
            }
        };


        // Remote stream handling
        pc.ontrack = (event) => {

            if (event.streams && event.streams[0]) {

                setRemoteStream(event.streams[0]);

            } else {

                const stream = new MediaStream([event.track]);

                setRemoteStream(stream);
            }
        };


        // Connection state
        pc.onconnectionstatechange = () => {

            console.log(
                `${role} connection state:`,
                pc.connectionState
            );

            if (pc.connectionState === "connected") {
                setCallStatus("connected");
                setCallActive(true);
            }

            if (pc.connectionState === "failed") {

                setCallStatus("failed");

                setTimeout(() => {
                    handleEndCall();
                }, 2000);
            }
        };


        // ICE connection state
        pc.oniceconnectionstatechange = () => {

            console.log(
                `${role} ICE state:`,
                pc.iceConnectionState
            );
        };


        // Signaling state
        pc.onsignalingstatechange = () => {

            console.log(
                `${role} signaling state:`,
                pc.signalingState
            );
        };


        setPeerConnection(pc);

        return pc;
    };


    // Caller: Create and send offer
    const initializeCallerCall = async () => {

        try {

            setCallStatus("connecting");

            const stream = await initializeMedia(
                callType === "video"
            );

            const pc = createPeerConnection(stream, "CALLER");

            const offer = await pc.createOffer({
                offerToReceiveAudio: true,
                offerToReceiveVideo: callType === "video"
            });

            await pc.setLocalDescription(offer);

            socket.emit("webrtc_offer", {
                offer,
                receiverId: currentCall?.participantId,
                callId: currentCall?.callId
            });

            console.log("Caller: WebRTC offer sent");

        } catch (error) {

            console.error("Caller error:", error);

            setCallStatus("failed");

            setTimeout(() => {
                handleEndCall();
            }, 2000);
        }
    };


    // Receiver: Accept call
    const handleAnswerCall = async () => {

        try {

            setCallStatus("connecting");

            const stream = await initializeMedia(
                callType === "video"
            );

            createPeerConnection(stream, "RECEIVER");

            socket.emit("accept_call", {
                callerId: incomingCall?.callerId,
                callId: incomingCall?.callId,

                receiverInfo: {
                    username: user?.username,
                    profilePicture: user?.profilePicture
                }
            });

            setCurrentCall({
                callId: incomingCall?.callId,
                participantId: incomingCall?.callerId,
                participantName: incomingCall?.callerName,
                participantAvatar: incomingCall?.callerAvatar
            });

            clearIncomingCall();

            console.log("Receiver: Call accepted");

        } catch (error) {

            console.error("Receiver error:", error);

            handleEndCall();
        }
    };


    // Reject call
    const handleRejectCall = () => {

        if (incomingCall) {

            socket.emit("reject_call", {
                callerId: incomingCall.callerId,
                callId: incomingCall.callId
            });
        }

        endCall();
    };


    // End call
    const handleEndCall = () => {

        const participantId =
            currentCall?.participantId ||
            incomingCall?.callerId;

        const callId =
            currentCall?.callId ||
            incomingCall?.callId;

        if (participantId && callId && socket) {

            socket.emit("end_call", {
                callId,
                participantId
            });
        }

        endCall();
    };


    // Socket event listeners
    useEffect(() => {

        if (!socket) return;


        // Caller: Call accepted
        const handleCallAccepted = () => {

            if (currentCall) {

                setTimeout(() => {
                    initializeCallerCall();
                }, 500);
            }
        };


        // Call rejected
        const handleCallRejected = () => {

            setCallStatus("rejected");

            setTimeout(() => {
                endCall();
            }, 2000);
        };


        // Call ended
        const handleCallEnded = () => {

            endCall();
        };


        // Receiver: Receive WebRTC offer
        const handleWebRTCOffer = async ({
            offer,
            senderId,
            callId
        }) => {

            const pc = useVideoCallStore.getState().peerConnection;

            if (!pc) {
                console.error("Peer connection not available");
                return;
            }

            try {

                await pc.setRemoteDescription(
                    new RTCSessionDescription(offer)
                );

                await processQueuedIceCandidates();

                const answer = await pc.createAnswer();

                await pc.setLocalDescription(answer);

                socket.emit("webrtc_answer", {
                    answer,
                    receiverId: senderId,
                    callId
                });

                console.log("Receiver: WebRTC answer sent");

            } catch (error) {

                console.error("Receiver offer error:", error);
            }
        };


        // Caller: Receive WebRTC answer
        const handleWebRTCAnswer = async ({
            answer,
            senderId,
            callId
        }) => {

            const pc = useVideoCallStore.getState().peerConnection;

            if (!pc || pc.signalingState === "closed") {
                return;
            }

            try {

                await pc.setRemoteDescription(
                    new RTCSessionDescription(answer)
                );

                await processQueuedIceCandidates();

                console.log("Caller: Remote answer received");

            } catch (error) {

                console.error("Caller answer error:", error);
            }
        };


        // Handle ICE candidates
        const handleWebRTCIceCandidates = async ({
            candidate,
            senderId
        }) => {

            const pc = useVideoCallStore.getState().peerConnection;

            if (!candidate) return;

            if (pc && pc.remoteDescription) {

                try {

                    await pc.addIceCandidate(
                        new RTCIceCandidate(candidate)
                    );

                    console.log("ICE candidate added");

                } catch (error) {

                    console.error("ICE candidate error:", error);
                }

            } else {

                console.log("Queuing ICE candidate");

                addIceCandidate(candidate);
            }
        };


        // Register socket listeners
        socket.on("call_accepted", handleCallAccepted);
        socket.on("call_rejected", handleCallRejected);
        socket.on("call_ended", handleCallEnded);

        socket.on("webrtc_offer", handleWebRTCOffer);
        socket.on("webrtc_answer", handleWebRTCAnswer);
        socket.on("webrtc_ice_candidate", handleWebRTCIceCandidates);


        console.log("Socket listeners registered");


        // Remove listeners
        return () => {

            socket.off("call_accepted", handleCallAccepted);
            socket.off("call_rejected", handleCallRejected);
            socket.off("call_ended", handleCallEnded);

            socket.off("webrtc_offer", handleWebRTCOffer);
            socket.off("webrtc_answer", handleWebRTCAnswer);
            socket.off("webrtc_ice_candidate", handleWebRTCIceCandidates);
        };

    }, [
        socket,
        currentCall,
        incomingCall,
        user,
        callType,
        addIceCandidate,
        processQueuedIceCandidates,
        setCallStatus
    ]);


    // Hide modal
    if (!isCallModalOpen && !incomingCall) {
        return null;
    }


    const shouldShowActiveCall =
        isCallActive ||
        callStatus === "calling" ||
        callStatus === "connecting";


    return (

        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-75">

            <div
                className={`relative w-full h-full max-w-4xl max-h-[48rem] rounded-lg overflow-hidden ${
                    theme === "dark"
                        ? "bg-gray-900"
                        : "bg-white"
                }`}
            >

                {/* Incoming call UI */}
                {incomingCall && !isCallActive && (

                    <div className="flex flex-col items-center justify-center h-full p-8">

                        <div className="text-center mb-8">

                            <div className="w-32 h-32 rounded-full bg-gray-300 mx-auto mb-4 overflow-hidden">

                                <img
                                    src={displayInfo?.avatar}
                                    alt={displayInfo?.name || "Caller"}
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                        e.target.src = "/placeholder.svg"
                                    }}
                                />

                            </div>

                            <h2
                                className={`text-2xl font-semibold mb-2 ${
                                    theme === "dark"
                                        ? "text-white"
                                        : "text-gray-900"
                                }`}
                            >
                                {displayInfo?.name}
                            </h2>

                            <p
                                className={`text-lg ${
                                    theme === "dark"
                                        ? "text-gray-300"
                                        : "text-gray-600"
                                }`}
                            >
                                Incoming {callType} call...
                            </p>

                        </div>


                        <div className="flex space-x-6">

                            {/* Reject */}
                            <button
                                onClick={handleRejectCall}
                                className="w-16 h-16 bg-red-500 hover:bg-red-600 rounded-full flex items-center justify-center text-white transition-colors"
                            >
                                <FaPhoneSlash className="w-6 h-6" />
                            </button>


                            {/* Accept */}
                            <button
                                onClick={handleAnswerCall}
                                className="w-16 h-16 bg-green-500 hover:bg-green-600 rounded-full flex items-center justify-center text-white transition-colors"
                            >
                                <FaVideo className="w-6 h-6" />
                            </button>

                        </div>

                    </div>
                )}


                {/* Active call UI */}
                {shouldShowActiveCall && (

                    <div className="relative w-full h-full">

                        {/* Remote video */}
                        {callType === "video" && (

                            <video
                                ref={remoteVideoRef}
                                autoPlay
                                playsInline
                                className={`w-full h-full object-cover bg-gray-800 ${
                                    remoteStream ? "block" : "hidden"
                                }`}
                            />
                        )}


                        {/* Avatar and status */}
                        {(!remoteStream || callType !== "video") && (

                            <div className="w-full h-full bg-gray-800 flex items-center justify-center">

                                <div className="text-center">

                                    <div className="w-32 h-32 rounded-full bg-gray-600 mx-auto mb-4 overflow-hidden">

                                        <img
                                            src={displayInfo?.avatar}
                                            alt={displayInfo?.name || "Participant"}
                                            className="w-full h-full object-cover"
                                            onError={(e) => {
                                        e.target.src = "/placeholder.svg"
                                    }}
                                        />

                                    </div>

                                    <p className="text-white text-xl">

                                        {callStatus === "calling"
                                            ? `Calling ${displayInfo?.name}...`
                                            : callStatus === "connecting"
                                            ? "Connecting..."
                                            : callStatus === "connected"
                                            ? displayInfo?.name
                                            : callStatus === "failed"
                                            ? "Connection failed"
                                            : displayInfo?.name}

                                    </p>

                                </div>

                            </div>
                        )}


                        {/* Local video */}
                        {callType === "video" && localStream && (

                            <div className="absolute top-4 right-4 w-48 h-36 bg-gray-800 rounded-lg overflow-hidden border-2 border-white">

                                <video
                                    ref={localVideoRef}
                                    autoPlay
                                    playsInline
                                    muted
                                    className="w-full h-full object-cover"
                                />

                            </div>
                        )}


                        {/* Call status */}
                        <div className="absolute top-4 left-4">

                            <div
                                className={`px-4 py-2 rounded-full ${
                                    theme === "dark"
                                        ? "bg-gray-800"
                                        : "bg-white"
                                } bg-opacity-75`}
                            >

                                <p
                                    className={`text-sm ${
                                        theme === "dark"
                                            ? "text-white"
                                            : "text-gray-900"
                                    }`}
                                >
                                    {callStatus === "connected"
                                        ? "Connected"
                                        : callStatus}
                                </p>

                            </div>

                        </div>


                        {/* Call controls */}
                        <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2">

                            <div className="flex items-center space-x-4">

                                {/* Video toggle */}
                                {callType === "video" && (

                                    <button
                                        onClick={toggleVideo}
                                        className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
                                            isVideoEnabled
                                                ? "bg-gray-600 hover:bg-gray-700 text-white"
                                                : "bg-red-500 hover:bg-red-600 text-white"
                                        }`}
                                    >
                                        {isVideoEnabled ? (
                                            <FaVideo className="w-5 h-5" />
                                        ) : (
                                            <FaPhoneSlash className="w-5 h-5" />
                                        )}
                                    </button>
                                )}


                                {/* Audio toggle */}
                                <button
                                    onClick={toggleAudio}
                                    className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
                                        isAudioEnabled
                                            ? "bg-gray-600 hover:bg-gray-700 text-white"
                                            : "bg-red-500 hover:bg-red-600 text-white"
                                    }`}
                                >
                                    {isAudioEnabled ? (
                                        <FaMicrophone className="w-5 h-5" />
                                    ) : (
                                        <FaMicrophoneSlash className="w-5 h-5" />
                                    )}
                                </button>


                                {/* End call */}
                                <button
                                    onClick={handleEndCall}
                                    className="w-16 h-16 bg-red-500 hover:bg-red-600 rounded-full flex items-center justify-center text-white transition-colors"
                                >
                                    <FaPhoneSlash className="w-5 h-5" />
                                </button>

                            </div>

                        </div>

                    </div>
                )}


                {/* Cancel outgoing call */}
                {callStatus === "calling" && (

                    <button
                        onClick={handleEndCall}
                        className="absolute top-4 right-4 w-8 h-8 bg-gray-600 hover:bg-gray-700 rounded-full flex items-center justify-center text-white transition-colors"
                    >
                        <FaXmark className="w-5 h-5" />
                    </button>
                )}

            </div>

        </div>
    );
};

export default VideoCallModal;
