import User from "../models/User.js";

/**
 * Fetches authenticated user details from MongoDB using the userId attached by authMiddleware.
 */
const getDashboard = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select("-__v");

    if (!user) {
      return res.status(404).json({
        message: "Authenticated user not found.",
      });
    }

    return res.status(200).json({
      message: "Dashboard data fetched successfully",
      user: {
        userId: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        dob: user.dob,
        gender: user.gender,
        createdAt: user.createdAt,
      },
    });
  } catch (err) {
    console.error("Dashboard controller error:", err);
    return res.status(500).json({
      message: "Something went wrong while fetching dashboard data.",
    });
  }
};

export { getDashboard };

