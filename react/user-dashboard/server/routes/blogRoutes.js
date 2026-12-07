import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import {
  createBlog,
  getBlogs,
  deleteBlog,
} from "../controllers/blogController.js";

const router = express.Router();

// Any authenticated user (Admin, Customer, Client, etc.) can read, create, and delete their own blogs
router.get("/blogs", authMiddleware, getBlogs);
router.post("/blogs", authMiddleware, createBlog);
router.delete("/blogs/:id", authMiddleware, deleteBlog);

export default router;

