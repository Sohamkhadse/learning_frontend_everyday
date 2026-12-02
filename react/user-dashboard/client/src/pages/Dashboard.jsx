import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useUser } from "../context/UserContext";
import { useMessage } from "../context/MessageContext";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3011";

const Dashboard = () => {
    const navigate = useNavigate();
    const { user, logout } = useUser();
    const { triggerMessage } = useMessage();

    const [dashboardUser, setDashboardUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!user.isLogin) return;

        const fetchDashboardData = async () => {
            const token = localStorage.getItem("token");

            if (!token) {
                logout();
                navigate("/login", { replace: true });
                return;
            }

            try {
                const res = await fetch(`${API_URL}/api/dashboard`, {
                    method: "GET",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                });

                const data = await res.json();

                if (res.status === 401) {
                    logout();
                    triggerMessage("error", data.message || "Session expired. Please login again.");
                    navigate("/login", { replace: true });
                    return;
                }

                if (!res.ok) {
                    setError(data.message || "Failed to load dashboard.");
                    return;
                }

                setDashboardUser(data.user);
            } catch {
                setError("Unable to connect to the server.");
            } finally {
                setLoading(false);
            }
        };

        fetchDashboardData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user.isLogin]);

    if (!user.isLogin) return <Navigate to="/login" replace />;

    const handleLogout = () => {
        logout();
        triggerMessage("success", "Logged out successfully.");
        navigate("/login", { replace: true });
    };

    return (
        <div className="min-h-screen bg-card text-white p-10">
            <div className="max-w-3xl mx-auto bg-[var(--color-input)] rounded-2xl p-8 shadow-lg">
                <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-4 mb-6">
                    <div>
                        <h1 className="text-3xl font-bold">User Dashboard</h1>
                        <p className="text-[var(--color-text-muted)] text-sm mt-1">
                            Protected by JWT Authentication
                        </p>
                    </div>
                    <button
                        onClick={handleLogout}
                        className="px-5 py-2.5 bg-white text-black font-semibold rounded-xl cursor-pointer hover:opacity-90 transition-opacity"
                    >
                        Logout
                    </button>
                </div>

                {loading ? (
                    <p className="text-[var(--color-text-muted)]">Loading dashboard data...</p>
                ) : error ? (
                    <p className="text-red-400">{error}</p>
                ) : (
                    <div className="space-y-3">
                        <h2 className="text-xl font-semibold mb-3">Authenticated User Info</h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-card p-5 rounded-xl">
                            <div>
                                <span className="text-xs uppercase text-[var(--color-text-muted)]">User ID</span>
                                <p className="font-mono text-sm break-all">{dashboardUser?.userId}</p>
                            </div>
                            <div>
                                <span className="text-xs uppercase text-[var(--color-text-muted)]">Email</span>
                                <p className="font-semibold">{dashboardUser?.email}</p>
                            </div>
                            {dashboardUser?.firstName || dashboardUser?.lastName ? (
                                <div>
                                    <span className="text-xs uppercase text-[var(--color-text-muted)]">Name</span>
                                    <p>{`${dashboardUser.firstName || ""} ${dashboardUser.lastName || ""}`.trim()}</p>
                                </div>
                            ) : null}
                            {dashboardUser?.phone ? (
                                <div>
                                    <span className="text-xs uppercase text-[var(--color-text-muted)]">Phone</span>
                                    <p>{dashboardUser.phone}</p>
                                </div>
                            ) : null}
                            {dashboardUser?.dob ? (
                                <div>
                                    <span className="text-xs uppercase text-[var(--color-text-muted)]">D.O.B.</span>
                                    <p>{dashboardUser.dob}</p>
                                </div>
                            ) : null}
                            {dashboardUser?.gender ? (
                                <div>
                                    <span className="text-xs uppercase text-[var(--color-text-muted)]">Gender</span>
                                    <p>{dashboardUser.gender}</p>
                                </div>
                            ) : null}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Dashboard;
