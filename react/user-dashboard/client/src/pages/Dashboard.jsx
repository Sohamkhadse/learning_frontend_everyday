import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useUser } from "../context/UserContext";
import { useMessage } from "../context/MessageContext";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3011";

const ROLE_ENDPOINTS = {
    Admin: "/api/admin/dashboard",
    Customer: "/api/customer/dashboard",
    Client: "/api/client/dashboard",
};

const ROLE_ROUTES = {
    Admin: "/admin/dashboard",
    Customer: "/customer/dashboard",
    Client: "/client/dashboard",
};

const Dashboard = ({ allowedRole = "" }) => {
    const navigate = useNavigate();
    const { user, logout } = useUser();
    const { triggerMessage } = useMessage();

    const [dashboardUser, setDashboardUser] = useState(null);
    const [roleSummary, setRoleSummary] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const activeRole = allowedRole || user.role;
    const endpoint = ROLE_ENDPOINTS[activeRole] || "/api/dashboard";

    useEffect(() => {
        if (!user.isLogin) return;
        if (allowedRole && user.role && user.role !== allowedRole) return;

        const fetchDashboardData = async () => {
            const token = localStorage.getItem("token");

            if (!token) {
                logout();
                navigate("/login", { replace: true });
                return;
            }

            try {
                const res = await fetch(`${API_URL}${endpoint}`, {
                    method: "GET",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                });

                const data = await res.json().catch(() => ({}));

                if (res.status === 401) {
                    logout();
                    triggerMessage("error", data.message || "Session expired. Please login again.");
                    navigate("/login", { replace: true });
                    return;
                }

                if (res.status === 403) {
                    triggerMessage("error", data.message || "Access denied for this role.");
                    navigate(ROLE_ROUTES[user.role] || "/dashboard", { replace: true });
                    return;
                }

                if (!res.ok) {
                    setError(data.message || "Failed to load dashboard.");
                    return;
                }

                setDashboardUser(data.user);
                setRoleSummary(data.roleSummary || "");
            } catch {
                setError("Unable to connect to the server.");
            } finally {
                setLoading(false);
            }
        };

        fetchDashboardData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user.isLogin, endpoint, allowedRole]);

    if (!user.isLogin) return <Navigate to="/login" replace />;

    if (allowedRole && user.role && user.role !== allowedRole) {
        return <Navigate to={ROLE_ROUTES[user.role] || "/dashboard"} replace />;
    }

    const handleLogout = () => {
        logout();
        triggerMessage("success", "Logged out successfully.");
        navigate("/login", { replace: true });
    };

    const headingRole = dashboardUser?.role || activeRole;

    return (
        <div className="min-h-screen bg-[var(--color-shadow)] text-white p-6 sm:p-10">
            <div className="max-w-3xl mx-auto bg-[var(--color-card)] border border-[var(--color-border)]/40 rounded-3xl p-8 shadow-2xl">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--color-border)]/50 pb-5 mb-6">
                    <div>
                        <div className="flex items-center gap-3">
                            <h1 className="text-3xl font-bold">
                                {headingRole ? `${headingRole} Dashboard` : "User Dashboard"}
                            </h1>
                            {headingRole && (
                                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[var(--color-brand)] text-white">
                                    {headingRole}
                                </span>
                            )}
                        </div>
                        <p className="text-[var(--color-text-muted)] text-sm mt-1">
                            {roleSummary || "Protected by JWT & Role-Based Authentication"}
                        </p>
                    </div>
                    <div className="flex items-center gap-3">
                        <Link
                            to="/blog"
                            className="px-5 py-2.5 bg-[var(--color-input)] hover:bg-[var(--color-border)]/50 border border-[var(--color-border)]/60 text-white font-semibold rounded-xl transition-colors"
                        >
                            Blog
                        </Link>
                        <button
                            onClick={handleLogout}
                            className="px-5 py-2.5 bg-[var(--color-brand)] hover:bg-[var(--color-brand-hover)] text-white font-semibold rounded-xl cursor-pointer transition-colors"
                        >
                            Logout
                        </button>
                    </div>
                </div>

                {loading ? (
                    <p className="text-[var(--color-text-muted)]">Loading dashboard data...</p>
                ) : error ? (
                    <p className="text-red-400">{error}</p>
                ) : (
                    <div className="space-y-3">
                        <h2 className="text-lg font-semibold mb-3 text-[var(--color-text-primary)]">
                            Authenticated User Info
                        </h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[var(--color-input)] border border-[var(--color-border)]/40 p-5 rounded-2xl">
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
                            {dashboardUser?.role ? (
                                <div>
                                    <span className="text-xs uppercase text-[var(--color-text-muted)]">Role</span>
                                    <p className="font-semibold text-[var(--color-brand-hover)]">{dashboardUser.role}</p>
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
