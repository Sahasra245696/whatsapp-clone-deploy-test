import React, { useCallback, useEffect } from 'react'
import useUserStore from "../../store/useUserStore"
import useVideoCallStore from '../../store/videoCallStore'
import VideoCallModal from "./videoCallModal";

function VideoCallManager({ socket }) {
    const {setIncominCall , 
        setCurrentCall ,
        setCallType , 
        setCallModalOpen , 
        endCall , 
        setCallStatus} = useVideoCallStore();

    const {user}= useUserStore();

    useEffect(() => {
        if(!socket) return ;

        //habdel incoming call 
        const handleIncomingCall = ({callerId, callerName , callerAvatar , callType , callId }) => {
            setIncominCall({
                callerId,
                callerName,
                callerAvatar,
                callId
            })

            setCallType(callType)
            setCallModalOpen(true);
            setCallStatus("ringing")
        }

        const handleCallEnded = ({reason}) => {
            setCallStatus("failed")
            setTimeout(() => {
                endCall();
            },2000)
        }

        socket.on("incoming_call" , handleIncomingCall)
        socket.on("call_failed" , handleCallEnded)

        return () => {
             socket.off("incoming_call" , handleIncomingCall)
        socket.off("call_failed" , handleCallEnded)
        }
    }  , [socket , setIncominCall , setCallType , setCallModalOpen , setCallStatus ,endCall ]) ;

    //memorized function to initiate the call
    const initiateCall = useCallback((receiverId , receiverName , receicerAvatar , callType="video") => {
        const callId = `${user?._id}-${receiverId}-${Date.now()}`;

        const callData = {
            callId ,
            participantId : receiverId,
            participantName : receiverName,
            participantAvatar : receicerAvatar,
        }

        setCurrentCall(callData)
        setCallType(callType)
        setCallModalOpen(true)
        setCallStatus("calling")

        //Emit the call initiate
        socket.emit("initiate_call" , {
            callerId : user?._id,
            receiverId,
            callType,
            callerInfo: {
                username  : user.username,
                profilePicture : user.profilePicture,
            }
        })
    }, [
            user  , socket , setCurrentCall , setCallType , setCallModalOpen , setCallStatus
        ])

        //expose the initiate call functionn too store the data
        useEffect(() => {
    useVideoCallStore.setState({ initiateCall });

    return () => {
        if (useVideoCallStore.getState().initiateCall === initiateCall) {
            useVideoCallStore.setState({ initiateCall: null });
        }
    };
}, [initiateCall]);

  return <VideoCallModal socket={socket} />;
};

export default VideoCallManager;