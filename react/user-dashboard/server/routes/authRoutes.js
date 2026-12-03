import express from "express";
import {
  sendEmail,
  validateOtp,
  roleBasedLogin,
} from "../controllers/authController.js";

const router = express.Router();

router.post("/send-email", sendEmail);
router.post("/validate-otp", validateOtp);
router.post("/login", roleBasedLogin);

export default router;

