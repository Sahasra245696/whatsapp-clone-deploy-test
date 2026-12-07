/*
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import "./App.css";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import Login from "./pages/user-login/Login";
import Setting from "./pages/settingSection/Setting";
import { ProtectedRoute, PublicRoute } from "./protected";

import HomePage from "./components/HomePage";
import UserDetails from "./components/UserDetails";
import Status from "./pages/statusSections/Status";
import useUserStore from "./store/useUserStore";
import { useEffect } from "react";
import { disconnectSocket, initializeSocket } from "./services/chat.Service";
import { useChatStore } from "./store/chatStore";

function App() {
  const {user} = useUserStore();
  const {setCurrentUser , initsocketListners , cleanup} = useChatStore();

  useEffect(() =>{
    if(user?._id){
      const socket = initializeSocket();

      if(socket){
        setCurrentUser(user);

        initializeSocket();
      }

    }

    return () =>{
      cleanup();
      disconnectSocket();
    }
  },[user , setCurrentUser , initsocketListners , cleanup])
  return (
    <>
      <ToastContainer
        position="top-right"
        autoClose={3000}
      />

      <Router>
        <Routes>
          <Route element={<PublicRoute />}>
            <Route
              path="/user-login"
              element={<Login />}
            />
          </Route>

          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<HomePage />} />

            <Route
              path="/user-profile"
              element={<UserDetails />}
            />

            <Route
              path="/status"
              element={<Status />}
            />

            <Route
              path="/setting"
              element={<Setting />}
            />
          </Route>

          <Route
            path="*"
            element={<Navigate to="/" replace />}
          />
        </Routes>
      </Router>
    </>
  );
}

export default App;
*/

import './App.css';
import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";

import Login from './pages/user-login/Login';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import { PublicRoute, ProtectedRoute } from './protected';
import HomePage from "./components/HomePage";
import UserDetails from "./components/UserDetails";
import Status from "./pages/statusSections/status";
import Setting from "./pages/settingSection/Setting";

import useUserStore from './store/useUserStore';
import {
    disconnectSocket,
    initializeSocket
} from './services/chat.Service';

import { useChatStore } from './store/chatStore';

function App() {
    const userId = useUserStore((state) => state.user?._id);
    const setCurrentUser = useChatStore((state) => state.setCurrentUser);
    const initializeSocketListners = useChatStore(
        (state) => state.initializeSocketListners
    );
    const cleanup = useChatStore((state) => state.cleanup);

    useEffect(() => {
        if (!userId) return;

        const socket = initializeSocket();

        if (socket) {
            const currentUser = useUserStore.getState().user;

            setCurrentUser(currentUser);
            initializeSocketListners();
        }

        return () => {
            cleanup();
            disconnectSocket();
        };

    }, [
        userId,
        setCurrentUser,
        initializeSocketListners,
        cleanup
    ]);

    return (
        <>
            <ToastContainer
                position="top-right"
                autoClose={3000}
            />

            <Router>
                <Routes>
                    <Route element={<PublicRoute />}>
                        <Route
                            path="/user-login"
                            element={<Login />}
                        />
                    </Route>

                    <Route element={<ProtectedRoute />}>
                        <Route
                            path="/"
                            element={<HomePage />}
                        />

                        <Route
                            path="/user-profile"
                            element={<UserDetails />}
                        />

                        <Route
                            path="/status"
                            element={<Status />}
                        />

                        <Route
                            path="/setting"
                            element={<Setting />}
                        />
                    </Route>
                </Routes>
            </Router>
        </>
    );
}

export default App;
