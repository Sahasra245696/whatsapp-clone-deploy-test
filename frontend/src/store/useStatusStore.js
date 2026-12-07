
import { create } from "zustand";
import { getSocket } from "../services/chat.Service";
import axiosInstance from "../services/url.sevice";

const useStatusStore = create((set, get) => ({
    // State
    statuses: [],
    loading: false,
    error: null,

    // Setters
    setStatuses: (statuses) => set({ statuses }),
    setLoading: (loading) => set({ loading }),
    setError: (error) => set({ error }),

    // Initialize socket listeners
    initializeSocket: () => {
        const socket = getSocket();

        if (!socket) {
            console.log("Socket not available for status listeners");
            return;
        }

        // Remove old listeners before registering new ones
        get().cleanupSocket();

        // New status received
        socket.on("new_status", (newStatus) => {
            set((state) => ({
                statuses: state.statuses.some(
                    (status) => status._id === newStatus._id
                )
                    ? state.statuses
                    : [newStatus, ...state.statuses]
            }));
        });

        // Status deleted
        socket.on("status_deleted", (statusId) => {
            set((state) => ({
                statuses: state.statuses.filter(
                    (status) => status._id !== statusId
                )
            }));
        });

        // Status viewed
        socket.on("status_viewed", (data) => {
            set((state) => ({
                statuses: state.statuses.map((status) =>
                    status._id === data.statusId
                        ? {
                            ...status,
                            viewers: data.viewers
                        }
                        : status
                )
            }));
        });

        console.log("Status socket listeners registered");
    },

    // Cleanup socket listeners
    cleanupSocket: () => {
        const socket = getSocket();

        if (socket) {
            socket.off("new_status");
            socket.off("status_deleted");
            socket.off("status_viewed");
        }
    },

    // Fetch all statuses
    fetchStatuses: async () => {
        set({ loading: true, error: null });

        try {
            const { data } = await axiosInstance.get("/status");

            set({
                statuses: data.data || [],
                loading: false
            });

            return data.data || [];

        } catch (error) {
            console.error("Error fetching statuses:", error);

            set({
                error: error.response?.data?.message || error.message,
                loading: false
            });

            return [];
        }
    },

    // Create status
    createStatus: async (statusData) => {
        set({ loading: true, error: null });

        try {
            const formData = new FormData();

            if (statusData.file) {
                formData.append("media", statusData.file);
            }

            if (statusData.content?.trim()) {
                formData.append("content", statusData.content.trim());
            }

            const { data } = await axiosInstance.post(
                "/status",
                formData
            );

            if (data.data) {
                set((state) => ({
                    statuses: state.statuses.some(
                        (status) => status._id === data.data._id
                    )
                        ? state.statuses
                        : [data.data, ...state.statuses],
                    loading: false
                }));
            } else {
                set({ loading: false });
            }

            return data.data;

        } catch (error) {
            console.error("Error creating status:", error);

            set({
                error: error.response?.data?.message || error.message,
                loading: false
            });

            throw error;
        }
    },

    // View status
    viewStatus: async (statusId) => {
        try {
            const { data } = await axiosInstance.put(
                `/status/${statusId}/view`
            );

            // Update local status as viewed
            set((state) => ({
                statuses: state.statuses.map((status) =>
                    status._id === statusId
                        ? {
                            ...status,
                            viewed: true,
                            ...(data.data?.viewers && {
                                viewers: data.data.viewers
                            })
                        }
                        : status
                )
            }));

            return data;

        } catch (error) {
            console.error("Error viewing status:", error);

            set({
                error: error.response?.data?.message || error.message
            });

            throw error;
        }
    },

    // Delete status
    deleteStatus: async (statusId) => {
        set({ loading: true, error: null });

        try {
            await axiosInstance.delete(`/status/${statusId}`);

            set((state) => ({
                statuses: state.statuses.filter(
                    (status) => status._id !== statusId
                ),
                loading: false
            }));

        } catch (error) {
            console.error("Error deleting status:", error);

            set({
                error: error.response?.data?.message || error.message,
                loading: false
            });

            throw error;
        }
    },

    // Get status viewers
    getStatusViewers: async (statusId) => {
        set({ loading: true, error: null });

        try {
            const { data } = await axiosInstance.get(
                `/status/${statusId}/viewers`
            );

            set({ loading: false });

            return data.data;

        } catch (error) {
            console.error("Error getting status viewers:", error);

            set({
                error: error.response?.data?.message || error.message,
                loading: false
            });

            throw error;
        }
    },

    // Group statuses by user
    getGroupedStatus: () => {
        const { statuses } = get();

        return statuses.reduce((acc, status) => {
            const statusUserId = status.user?._id;

            if (!statusUserId) return acc;

            if (!acc[statusUserId]) {
                acc[statusUserId] = {
                    id: statusUserId,
                    name: status.user?.username || "Unknown",
                    avatar: status.user?.profilePicture || "",
                    statuses: []
                };
            }

            acc[statusUserId].statuses.push({
                id: status._id,

                // Use media URL for image/video statuses
                media: status.imageOrVideoUrl || status.content || "",

                contentType: status.contentType || "text",
                timestamp: status.createdAt,
                viewers: status.viewers || []
            });

            return acc;
        }, {});
    },

    // Get current user's statuses
    getUserStatuses: (userId) => {
        const groupedStatus = get().getGroupedStatus();

        return userId
            ? groupedStatus[userId] || null
            : null;
    },

    // Get other users' statuses
    getOtherStatuses: (userId) => {
        const groupedStatus = get().getGroupedStatus();

        return Object.values(groupedStatus).filter(
            (contact) => contact.id !== userId
        );
    },

    // Clear error
    clearError: () => set({ error: null }),

    // Reset store
    reset: () =>
        set({
            statuses: [],
            loading: false,
            error: null
        })
}));

export default useStatusStore;
