/*
import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import Layout from "./Layout";
import ChatList from "../pages/chatSection/ChatList";
import { getAllUsers } from "../services/user.services";

const HomePage = () => {
    const [allUsers, setAllUsers] = useState([]);

    const getAllUser = async () => {
        try {
            const result = await getAllUsers();

            if (result.status === "success") {
                setAllUsers(result.data);
            }
        } catch (error) {
            console.error("Error fetching users:", error);
        }
    };

    useEffect(() => {
        getAllUser();
    }, []);

    return (
        <Layout>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5 }}
                className="h-full"
            >
                <ChatList contacts={allUsers} />
            </motion.div>
        </Layout>
    );
};

export default HomePage;
*/


import React, { useEffect, useState } from 'react';
import Layout from './Layout';
import { motion } from 'framer-motion';
import ChatList from '../pages/chatSection/ChatList';
import { getAllUsers } from '../services/user.services';

const HomePage = () => {
    const [allUsers, setAllUsers] = useState([]);

    const getAllUser = async () => {
        try {
            const result = await getAllUsers();

            console.log("API RESULT:", result);

            if (result.status === 'success') {
                setAllUsers(result.data);
            }
        } catch (error) {
            console.log("ERROR FETCHING USERS:", error);
        }
    };

    useEffect(() => {
        getAllUser();
    }, []);

    console.log("ALL USERS:", allUsers);

    return (
        <Layout>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5 }}
                className="h-full"
            >
                <ChatList contacts={allUsers} />
            </motion.div>
        </Layout>
    );
};

export default HomePage;
