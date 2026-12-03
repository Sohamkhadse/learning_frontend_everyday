import User from "../models/User.js";

const formatUser = (user) => ({
  userId: user._id,
  email: user.email,
  firstName: user.firstName,
  lastName: user.lastName,
  phone: user.phone,
  dob: user.dob,
  gender: user.gender,
  role: user.role,
  createdAt: user.createdAt,
});

const fetchAuthenticatedUser = async (req, res) => {
  const user = await User.findById(req.user.userId).select("-password -__v");

  if (!user) {
    res.status(404).json({
      message: "Authenticated user not found.",
    });
    return null;
  }

  return user;
};

/**
 * General protected dashboard for any authenticated user.
 */
const getDashboard = async (req, res) => {
  try {
    const user = await fetchAuthenticatedUser(req, res);
    if (!user) return;

    return res.status(200).json({
      message: "Dashboard data fetched successfully",
      user: formatUser(user),
    });
  } catch (err) {
    console.error("Dashboard controller error:", err);
    return res.status(500).json({
      message: "Something went wrong while fetching dashboard data.",
    });
  }
};

const createRoleDashboardHandler = (roleLabel, summary) => async (req, res) => {
  try {
    const user = await fetchAuthenticatedUser(req, res);
    if (!user) return;

    return res.status(200).json({
      message: `${roleLabel} dashboard data fetched successfully`,
      roleSummary: summary,
      user: formatUser(user),
    });
  } catch (err) {
    console.error(`${roleLabel} dashboard controller error:`, err);
    return res.status(500).json({
      message: "Something went wrong while fetching dashboard data.",
    });
  }
};

const getAdminDashboard = createRoleDashboardHandler(
  "Admin",
  "Admin access: manage users, roles, and system settings."
);

const getCustomerDashboard = createRoleDashboardHandler(
  "Customer",
  "Customer access: view your orders, profile, and account activity."
);

const getClientDashboard = createRoleDashboardHandler(
  "Client",
  "Client access: manage your projects, requests, and account details."
);

export {
  getDashboard,
  getAdminDashboard,
  getCustomerDashboard,
  getClientDashboard,
};
