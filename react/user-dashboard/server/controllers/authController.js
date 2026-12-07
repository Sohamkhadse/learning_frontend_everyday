import crypto from "crypto";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { redis, ensureRedisConnected } from "../config/redis.js";
import transporter from "../config/mailer.js";

const ROLE_REDIRECTS = {
  Admin: "/admin/dashboard",
  Customer: "/customer/dashboard",
  Client: "/client/dashboard",
};

const getRedirectPath = (role) => ROLE_REDIRECTS[role] || "/dashboard";

const generateOtp = () => {
  return Math.floor(1000 + Math.random() * 9000).toString();
};

const hashPassword = (password) => {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
};

const verifyPassword = (password, storedHash) => {
  if (!storedHash || !storedHash.includes(":")) return false;
  const [salt, key] = storedHash.split(":");
  const keyBuffer = Buffer.from(key, "hex");
  const derivedBuffer = crypto.scryptSync(password, salt, 64);
  if (keyBuffer.length !== derivedBuffer.length) return false;
  return crypto.timingSafeEqual(keyBuffer, derivedBuffer);
};

const signUserToken = (user) => {
  return jwt.sign(
    {
      userId: user._id.toString(),
      email: user.email,
      role: user.role || "",
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || "1h",
    }
  );
};

/**
 * Validates email, password, and selected role against an existing MongoDB user.
 * Returns { user } on success, or { status, message } on failure.
 */
const authenticateCredentials = async (email, password, role) => {
  if (!email || !email.trim() || !password) {
    return { status: 400, message: "Email and password are required !" };
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existingUser = await User.findOne({ email: normalizedEmail });

  if (!existingUser) {
    return { status: 404, message: "Account not found. Please register first." };
  }

  if (!existingUser.password) {
    return {
      status: 400,
      message: "This account has no password set. Please register again to set one.",
    };
  }

  if (!verifyPassword(password, existingUser.password)) {
    return { status: 401, message: "Invalid email or password." };
  }

  if (role && existingUser.role && existingUser.role !== role) {
    return { status: 403, message: "Selected role does not match this account." };
  }

  return { user: existingUser };
};

/**
 * Registers a new user and sends a 4-digit OTP via Redis + Nodemailer.
 * If the account already exists with a password, instructs the user to log in directly.
 */
const sendEmail = async (req, res) => {
  try {
    const redisReady = await ensureRedisConnected();
    if (!redisReady) {
      return res.status(503).json({
        message: "Redis is not connected. Run 'npm run redis' in another terminal first.",
      });
    }

    let { email, password, firstName, lastName, phone, dob, gender, role } =
      req.body;

    if (!email || !email.trim()) {
      return res.status(400).json({ message: "Email is required !" });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser && existingUser.password) {
      return res.status(409).json({
        message: "User already exists. Please login directly with email and password.",
      });
    }

    const profileFields = {};
    if (firstName !== undefined) profileFields.firstName = firstName;
    if (lastName !== undefined) profileFields.lastName = lastName;
    if (phone !== undefined) profileFields.phone = phone;
    if (dob !== undefined) profileFields.dob = dob;
    if (gender !== undefined) profileFields.gender = gender;
    if (role !== undefined) profileFields.role = role;
    if (password) profileFields.password = hashPassword(password);

    await User.findOneAndUpdate(
      { email: normalizedEmail },
      {
        $setOnInsert: { email: normalizedEmail },
        ...(Object.keys(profileFields).length > 0 ? { $set: profileFields } : {}),
      },
      { upsert: true, new: true }
    );

    const otp = generateOtp();

    await redis.set(`otp:${normalizedEmail}`, otp, {
      EX: 300,
    });

    await transporter.sendMail({
      from: "Testing Nodemailer",
      to: normalizedEmail,
      subject: "testing OTP",
      text: `your otp is ${otp} will exprise in 5 mins`,
    });

    return res.status(202).json({ message: "email sent successfully !" });
  } catch (err) {
    console.log(err);
    return res.status(500).json({ message: "somthing went wrong !", err: err.message });
  }
};

/**
 * Validates OTP from Redis and returns a signed JWT containing userId, email, and role.
 */
const validateOtp = async (req, res) => {
  try {
    const redisReady = await ensureRedisConnected();
    if (!redisReady) {
      return res.status(503).json({
        message: "Redis is not connected. Run 'npm run redis' in another terminal first.",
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

    const token = signUserToken(user);

    return res.status(200).json({
      message: "Verified successfully",
      token,
      redirectTo: getRedirectPath(user.role),
      user: {
        userId: user._id,
        email: user.email,
        role: user.role || "",
      },
    });
  } catch (err) {
    return res.status(500).json({ message: "somthing went wrong !", err: err.message });
  }
};

/**
 * Direct role-based login endpoint (email + password + optional role) returning a role-scoped JWT without OTP.
 */
const roleBasedLogin = async (req, res) => {
  try {
    const { email, password, role } = req.body;

    const authResult = await authenticateCredentials(email, password, role);
    if (!authResult.user) {
      return res.status(authResult.status).json({ message: authResult.message });
    }

    const user = authResult.user;

    if (role && user.role && user.role !== role) {
      return res.status(403).json({ message: "Selected role does not match this account." });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({ message: "JWT secret is not configured" });
    }

    const token = signUserToken(user);

    return res.status(200).json({
      message: `${user.role || "User"} login successful`,
      token,
      redirectTo: getRedirectPath(user.role),
      user: {
        userId: user._id,
        email: user.email,
        role: user.role || "",
      },
    });
  } catch (err) {
    return res.status(500).json({ message: "Something went wrong !", err: err.message });
  }
};

export { sendEmail, validateOtp, roleBasedLogin };

