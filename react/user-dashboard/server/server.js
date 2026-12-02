import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import nodemailer from "nodemailer";
import path from "path";
import { fileURLToPath } from "url";
import { createClient } from "redis";

import User from "./models/User.js";
import authMiddleware from "./middleware/authMiddleware.js";
import { getDashboard } from "./controllers/dashboardController.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, ".env") });

const app = express();

let port = process.env.PORT || 3021;

const redis = createClient({
  url: process.env.REDIS_URL,
  socket: {
    reconnectStrategy: (retries) => {
      if (retries >= 2) {
        return new Error("Redis connection failed");
      }
      return 500;
    },
  },
});

redis.on("error", (err) => {
  console.log(
    "an error occured while connecting redis : ",
    err?.message || err?.code || "Connection refused on port 6379"
  );
});

try {
  await redis.connect();
  console.log("redis connected !");
} catch {
  console.error(
    'Redis is not running on port 6379! Start Memurai ("C:\\Program Files\\Memurai\\memurai.exe") for OTP endpoints.'
  );
}

await mongoose.connect(
  process.env.MONGO_URI || "mongodb://localhost:27017/user-dashboard"
);
console.log("mongodb connected !");

const genrateOtp = () => {
  return Math.floor(1000 + Math.random() * 9000).toString();
};

app.use(cors());
app.use(express.json());

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 465,
  secure: (process.env.SMTP_SECURE ?? process.env.SMPT_SECURE) === "true",
  auth: {
    user: process.env.EMAIL_ACCOUNT,
    pass: process.env.EMAIL_PASSWORD,
  },
});

app.post("/send-email", async (req, res) => {
  try {
    if (!redis.isOpen) {
      return res.status(503).json({
        message: "Redis is not connected. Please start Redis / Memurai first.",
      });
    }

    let { email, firstName, lastName, phone, dob, gender } = req.body;

    if (!email || !email.trim()) {
      return res.status(400).json({ message: "Email is required !" });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Save or update user details in MongoDB so /validate-otp can issue a JWT with user._id
    const profileFields = {};
    if (firstName !== undefined) profileFields.firstName = firstName;
    if (lastName !== undefined) profileFields.lastName = lastName;
    if (phone !== undefined) profileFields.phone = phone;
    if (dob !== undefined) profileFields.dob = dob;
    if (gender !== undefined) profileFields.gender = gender;

    await User.findOneAndUpdate(
      { email: normalizedEmail },
      {
        $setOnInsert: { email: normalizedEmail },
        ...(Object.keys(profileFields).length > 0 ? { $set: profileFields } : {}),
      },
      { upsert: true, new: true }
    );

    const otp = genrateOtp();

    await redis.set(`otp:${normalizedEmail}`, otp, {
      EX: 300,
    });

    await transporter.sendMail({
      from: "Testing Nodemailer",
      to: normalizedEmail,
      subject: "testing OTP",
      text: `your otp is ${otp} will exprise in 5 mins`,
    });

    res.status(202).json({ message: "email sent successfully !" });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "somthing went wrong !", err: err.message });
  }
});

app.post("/validate-otp", async (req, res) => {
  try {
    if (!redis.isOpen) {
      return res.status(503).json({
        message: "Redis is not connected. Please start Redis / Memurai first.",
      });
    }

    let { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ message: "Email and OTP are required !" });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const getSavedOtp = await redis.get(`otp:${normalizedEmail}`);

    if (!getSavedOtp) {
      return res.status(400).json({ message: "otp is expried or not found !" });
    }

    if (getSavedOtp !== String(otp).trim()) {
      return res.status(400).json({ message: "invalid otp" });
    }

    await redis.del(`otp:${normalizedEmail}`);

    let user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      user = await User.create({ email: normalizedEmail });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({ message: "JWT secret is not configured" });
    }

    const token = jwt.sign(
      {
        userId: user._id.toString(),
        email: user.email,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: process.env.JWT_EXPIRES_IN || "1h",
      }
    );

    return res.status(200).json({
      message: "Verified successfully",
      token,
      user: {
        userId: user._id,
        email: user.email,
      },
    });
  } catch (err) {
    res.status(500).json({ message: "somthing went wrong !", err: err.message });
  }
});

// Protected Dashboard API
app.get("/api/dashboard", authMiddleware, getDashboard);

app.listen(port, () => {
  console.log("server is running on port : ", port);
});
