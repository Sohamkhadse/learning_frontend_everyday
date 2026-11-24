import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

// Load .env from the server directory
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, ".env") });

const secret = process.env.JWT_SECRET;

// 1. Create (sign) token using secret from .env
const token = jwt.sign(
  { userId: 101, email: "user@example.com" },
  secret,
  { expiresIn: process.env.JWT_EXPIRES_IN || "1h" }
);
console.log("Generated Token:\n", token);

// 2. Verify token
const decoded = jwt.verify(token, secret);
console.log("\nDecoded Data:\n", decoded);
