import "./config/env.js";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";

import { connectRedis } from "./config/redis.js";
import authRoutes from "./routes/authRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";

const app = express();
const port = process.env.PORT || 3021;

await connectRedis();

await mongoose.connect(
  process.env.MONGO_URI || "mongodb://localhost:27017/user-dashboard"
);
console.log("mongodb connected !");

app.use(cors());
app.use(express.json());

// Auth routes (/send-email, /validate-otp, and /api/auth/*)
app.use("/", authRoutes);
app.use("/api/auth", authRoutes);

// Protected & role-based dashboard routes (/api/dashboard, /api/admin/dashboard, etc.)
app.use("/api", dashboardRoutes);

app.listen(port, () => {
  console.log("server is running on port : ", port);
});
