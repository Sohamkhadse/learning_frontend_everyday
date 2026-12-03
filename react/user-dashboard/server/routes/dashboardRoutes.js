import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import authorizeRoles from "../middleware/roleMiddleware.js";
import {
  getDashboard,
  getAdminDashboard,
  getCustomerDashboard,
  getClientDashboard,
} from "../controllers/dashboardController.js";

const router = express.Router();

// General authenticated dashboard
router.get("/dashboard", authMiddleware, getDashboard);

// Role-protected routes
router.get(
  "/admin/dashboard",
  authMiddleware,
  authorizeRoles("Admin"),
  getAdminDashboard
);

router.get(
  "/customer/dashboard",
  authMiddleware,
  authorizeRoles("Customer"),
  getCustomerDashboard
);

router.get(
  "/client/dashboard",
  authMiddleware,
  authorizeRoles("Client"),
  getClientDashboard
);

export default router;

