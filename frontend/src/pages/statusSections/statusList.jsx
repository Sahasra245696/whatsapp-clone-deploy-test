
import React from "react";

function StatusList({ contact, onPreview, theme }) {

    const statuses = Array.isArray(contact?.statuses)
        ? contact.statuses
        : [];

    const lastStatus = statuses[statuses.length - 1];

    // Format timestamp
    const formatTimestamp = (timestamp) => {
        if (!timestamp) return "";

        const date = new Date(timestamp);

        if (Number.isNaN(date.getTime())) return "";

        return date.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    // Status ring calculations
    const radius = 46;
    const circumference = 2 * Math.PI * radius;

    const gap = statuses.length > 1 ? 8 : 0;

    const segmentLength =
        statuses.length > 0
            ? circumference / statuses.length
            : circumference;

    return (
        <div
            className="flex items-center space-x-4 py-2 px-2 cursor-pointer hover:bg-gray-100 dark:hover:bg-[#202c33] rounded-lg transition-all"
            onClick={onPreview}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onPreview?.();
                }
            }}
        >

            {/* Profile picture and status ring */}
            <div className="relative flex-shrink-0">

                <img
                    src={
                        contact?.avatar ||
                        "https://placehold.co/100x100?text=User"
                    }
                    alt={contact?.name || "User"}
                    className="h-14 w-14 rounded-full object-cover"
                    onError={(e) => {
                        e.currentTarget.src =
                            "https://placehold.co/100x100?text=User";
                    }}
                />

                {/* Status ring */}
                <svg
                    className="absolute inset-0 w-14 h-14"
                    viewBox="0 0 100 100"
                >

                    {statuses.length > 0 &&
                        statuses.map((status, index) => (

                            <circle
                                key={status.id || status._id || index}
                                cx="50"
                                cy="50"
                                r={radius}
                                fill="none"
                                stroke="#25D366"
                                strokeWidth="5"
                                strokeLinecap="round"
                                strokeDasharray={`${Math.max(
                                    segmentLength - gap,
                                    0
                                )} ${circumference}`}
                                strokeDashoffset={
                                    -index * segmentLength
                                }
                                transform="rotate(-90 50 50)"
                            />

                        ))}

                </svg>

            </div>

            {/* Contact name and timestamp */}
            <div className="min-w-0 flex-1">

                <p
                    className={`font-semibold truncate ${
                        theme === "dark"
                            ? "text-white"
                            : "text-gray-900"
                    }`}
                >
                    {contact?.name || "User"}
                </p>

                <p
                    className={`text-sm ${
                        theme === "dark"
                            ? "text-gray-400"
                            : "text-gray-500"
                    }`}
                >
                    {lastStatus
                        ? formatTimestamp(
                            lastStatus.timestamp ||
                            lastStatus.createdAt
                        )
                        : "No updates"}
                </p>

            </div>

        </div>
    );
}

export default StatusList;
