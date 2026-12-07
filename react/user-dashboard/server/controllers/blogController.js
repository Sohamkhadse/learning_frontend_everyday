import Blog from "../models/Blog.js";
import User from "../models/User.js";

/**
 * Creates and saves a new blog post authored by the authenticated user.
 */
const createBlog = async (req, res) => {
  try {
    const { title = "", content } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({
        message: "Blog content cannot be empty.",
      });
    }

    const user = await User.findById(req.user.userId).select("-password -__v");
    if (!user) {
      return res.status(404).json({
        message: "Authenticated user not found.",
      });
    }

    const fullName = `${user.firstName || ""} ${user.lastName || ""}`.trim();

    const blog = await Blog.create({
      author: user._id,
      authorEmail: user.email,
      authorName: fullName || user.email,
      authorRole: user.role || "",
      title: title.trim(),
      content: content.trim(),
    });

    return res.status(201).json({
      message: "Blog uploaded successfully!",
      blog,
    });
  } catch (err) {
    console.error("Create blog error:", err);
    return res.status(500).json({
      message: "Failed to upload blog.",
    });
  }
};

/**
 * Fetches saved blog posts from MongoDB (defaults to the logged-in user's own blogs,
 * or all users' blogs when ?scope=all is passed).
 */
const getBlogs = async (req, res) => {
  try {
    const filter =
      req.query.scope === "all" ? {} : { author: req.user.userId };

    const blogs = await Blog.find(filter).sort({ createdAt: -1 });

    return res.status(200).json({
      message: "Blogs fetched successfully",
      blogs,
    });
  } catch (err) {
    console.error("Get blogs error:", err);
    return res.status(500).json({
      message: "Failed to fetch blogs.",
    });
  }
};

/**
 * Deletes a blog post if it belongs to the authenticated user.
 */
const deleteBlog = async (req, res) => {
  try {
    const blog = await Blog.findById(req.params.id);

    if (!blog) {
      return res.status(404).json({ message: "Blog not found." });
    }

    if (blog.author.toString() !== req.user.userId) {
      return res.status(403).json({
        message: "You can only delete your own blogs.",
      });
    }

    await blog.deleteOne();

    return res.status(200).json({
      message: "Blog deleted successfully.",
      id: req.params.id,
    });
  } catch (err) {
    console.error("Delete blog error:", err);
    return res.status(500).json({
      message: "Failed to delete blog.",
    });
  }
};

export { createBlog, getBlogs, deleteBlog };

