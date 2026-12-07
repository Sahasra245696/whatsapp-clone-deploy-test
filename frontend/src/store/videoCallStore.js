
import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";

const useVideoCallStore = create(
    subscribeWithSelector((set, get) => ({

        // Call state
        currentCall: null,
        incomingCall: null,
        isCallActive: false,
        callType: null,

        // Media state
        localStream: null,
        remoteStream: null,
        isVideoEnabled: true,
        isAudioEnabled: true,

        // WebRTC state
        peerConnection: null,
        iceCandidatesQueue: [],

        // Modal state
        isCallModalOpen: false,
        callStatus: "idle",

        // Function exposed by VideoCallManager
        initiateCall: null,

        // Set current call
        setCurrentCall: (call) => {
            set({ currentCall: call });
        },

        // Set incoming call
        setIncomingCall: (call) => {
            set({ incomingCall: call });
        },

        // Backward-compatible spelling used in your manager
        setIncominCall: (call) => {
            set({ incomingCall: call });
        },

        // Set call active
        setCallActive: (active) => {
            set({ isCallActive: active });
        },

        // Set call type
        setCallType: (type) => {
            set({ callType: type });
        },

        // Set local stream
        setLocalStream: (stream) => {
            set({ localStream: stream });
        },

        // Set remote stream
        setRemoteStream: (stream) => {
            set({ remoteStream: stream });
        },

        // Set peer connection
        setPeerConnection: (pc) => {
            set({ peerConnection: pc });
        },

        // Open or close call modal
        setCallModalOpen: (open) => {
            set({ isCallModalOpen: open });
        },

        // Set call status
        setCallStatus: (status) => {
            set({ callStatus: status });
        },

        // Add ICE candidate to queue
        addIceCandidate: (candidate) => {
            const { iceCandidatesQueue } = get();

            set({
                iceCandidatesQueue: [
                    ...iceCandidatesQueue,
                    candidate
                ]
            });
        },

        // Process queued ICE candidates
        processQueuedIceCandidates: async () => {

            const { peerConnection, iceCandidatesQueue } = get();

            if (
                !peerConnection ||
                !peerConnection.remoteDescription ||
                iceCandidatesQueue.length === 0
            ) {
                return;
            }

            for (const candidate of iceCandidatesQueue) {

                try {
                    await peerConnection.addIceCandidate(
                        new RTCIceCandidate(candidate)
                    );
                } catch (error) {
                    console.error("ICE candidate error:", error);
                }
            }

            set({ iceCandidatesQueue: [] });
        },

        // Toggle video
        toggleVideo: () => {

            const { localStream, isVideoEnabled } = get();

            if (!localStream) return;

            const videoTracks = localStream.getVideoTracks();

            videoTracks.forEach((track) => {
                track.enabled = !isVideoEnabled;
            });

            set({
                isVideoEnabled: !isVideoEnabled
            });
        },

        // Toggle audio
        toggleAudio: () => {

            const { localStream, isAudioEnabled } = get();

            if (!localStream) return;

            const audioTracks = localStream.getAudioTracks();

            audioTracks.forEach((track) => {
                track.enabled = !isAudioEnabled;
            });

            set({
                isAudioEnabled: !isAudioEnabled
            });
        },

        // End call and clean up
        endCall: () => {

            const { localStream, peerConnection } = get();

            // Stop local media tracks
            if (localStream) {
                localStream.getTracks().forEach((track) => {
                    track.stop();
                });
            }

            // Close WebRTC connection
            if (peerConnection) {
                peerConnection.close();
            }

            // Reset call state
            set({

                currentCall: null,
                incomingCall: null,

                isCallActive: false,
                callType: null,

                localStream: null,
                remoteStream: null,

                isVideoEnabled: true,
                isAudioEnabled: true,

                peerConnection: null,
                iceCandidatesQueue: [],

                isCallModalOpen: false,
                callStatus: "idle"

            });
        },

        // Clear incoming call
        clearIncomingCall: () => {
            set({ incomingCall: null });
        }

    }))
);

export default useVideoCallStore;
