import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useUser } from "../context/UserContext";
import { useMessage } from "../context/MessageContext";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3011";

const ROLE_ROUTES = {
  Admin: "/admin/dashboard",
  Customer: "/customer/dashboard",
  Client: "/client/dashboard",
};

const getInitials = (name, email) => {
  const source = (name || email || "U").trim();
  return source
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
};

const Blog = () => {
  const navigate = useNavigate();
  const { user, logout } = useUser();
  const { triggerMessage } = useMessage();

  const [blogs, setBlogs] = useState([]);
  const [scope, setScope] = useState("mine"); // 'mine' | 'all'
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);

  const dashboardPath = ROLE_ROUTES[user.role] || "/dashboard";

  const handleUnauthorized = (msg) => {
    logout();
    triggerMessage("error", msg || "Session expired. Please login again.");
    navigate("/login", { replace: true });
  };

  useEffect(() => {
    if (!user.isLogin) return;

    const fetchBlogs = async () => {
      const token = localStorage.getItem("token");
      if (!token) {
        handleUnauthorized();
        return;
      }

      setLoading(true);
      try {
        const query = scope === "all" ? "?scope=all" : "";
        const res = await fetch(`${API_URL}/api/blogs${query}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await res.json().catch(() => ({}));

        if (res.status === 401) {
          handleUnauthorized(data.message);
          return;
        }

        if (!res.ok) {
          triggerMessage("error", data.message || "Failed to load blogs.");
          return;
        }

        setBlogs(data.blogs || []);
      } catch {
        triggerMessage("error", "Unable to reach server.");
      } finally {
        setLoading(false);
      }
    };

    fetchBlogs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.isLogin, scope]);

  if (!user.isLogin) return <Navigate to="/login" replace />;

  const handlePostBlog = async (e) => {
    e.preventDefault();

    if (!content.trim()) {
      triggerMessage("warning", "Write something before posting!");
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      handleUnauthorized();
      return;
    }

    setPosting(true);
    try {
      const res = await fetch(`${API_URL}/api/blogs`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ title, content }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.status === 401) {
        handleUnauthorized(data.message);
        return;
      }

      if (!res.ok) {
        triggerMessage("error", data.message || "Failed to upload blog.");
        return;
      }

      setBlogs((prev) => [data.blog, ...prev]);
      setTitle("");
      setContent("");
      triggerMessage("success", "Blog posted!");
    } catch {
      triggerMessage("error", "Unable to reach server.");
    } finally {
      setPosting(false);
    }
  };

  const handleDeleteBlog = async (blogId) => {
    const token = localStorage.getItem("token");
    if (!token) {
      handleUnauthorized();
      return;
    }

    try {
      const res = await fetch(`${API_URL}/api/blogs/${blogId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json().catch(() => ({}));

      if (res.status === 401) {
        handleUnauthorized(data.message);
        return;
      }

      if (!res.ok) {
        triggerMessage("error", data.message || "Could not delete blog.");
        return;
      }

      setBlogs((prev) => prev.filter((item) => item._id !== blogId));
      triggerMessage("success", "Blog deleted.");
    } catch {
      triggerMessage("error", "Unable to reach server.");
    }
  };

  const handleLogout = () => {
    logout();
    triggerMessage("success", "Logged out successfully.");
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-[var(--color-shadow)] text-white p-4 sm:p-8">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Top Bar */}
        <header className="bg-[var(--color-card)] border border-[var(--color-border)]/40 rounded-3xl px-6 py-5 shadow-xl flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl sm:text-3xl font-bold">Blog Feed</h1>
              {user.role && (
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[var(--color-brand)] text-white">
                  {user.role}
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-[var(--color-text-muted)] mt-1">
              Signed in as <span className="text-white">{user.email}</span>
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to={dashboardPath}
              className="px-4 py-2.5 rounded-xl bg-[var(--color-input)] hover:bg-[var(--color-border)]/50 border border-[var(--color-border)]/60 text-sm font-semibold text-white transition-colors"
            >
              Dashboard
            </Link>
            <button
              onClick={handleLogout}
              className="px-4 py-2.5 rounded-xl bg-[var(--color-brand)] hover:bg-[var(--color-brand-hover)] text-sm font-semibold text-white cursor-pointer transition-colors"
            >
              Logout
            </button>
          </div>
        </header>

        {/* Composer Card (Twitter-style) */}
        <form
          onSubmit={handlePostBlog}
          className="bg-[var(--color-card)] border border-[var(--color-border)]/40 rounded-3xl p-6 shadow-xl space-y-4"
        >
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title (optional)"
            maxLength={120}
            className="w-full rounded-xl bg-[var(--color-input)] border border-[var(--color-border)]/60 px-4 py-2.5 text-sm text-white placeholder:text-[var(--color-text-muted)] focus:outline-none focus:border-[var(--color-brand-hover)]"
          />

          <textarea
            rows={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="What's happening? Write your blog post..."
            maxLength={1000}
            className="w-full rounded-xl bg-[var(--color-input)] border border-[var(--color-border)]/60 px-4 py-3 text-sm text-white placeholder:text-[var(--color-text-muted)] focus:outline-none focus:border-[var(--color-brand-hover)] resize-none"
          />

          <div className="flex items-center justify-between">
            <span className="text-xs text-[var(--color-text-muted)]">
              {content.length} / 1000
            </span>
            <button
              type="submit"
              disabled={posting}
              className="px-6 py-2.5 rounded-xl bg-[var(--color-brand)] hover:bg-[var(--color-brand-hover)] text-white text-sm font-semibold cursor-pointer disabled:opacity-60 transition-colors"
            >
              {posting ? "Posting..." : "Post Blog"}
            </button>
          </div>
        </form>

        {/* Feed Tabs */}
        <div className="flex gap-2 bg-[var(--color-card)] border border-[var(--color-border)]/40 p-1.5 rounded-2xl w-fit">
          <button
            type="button"
            onClick={() => setScope("mine")}
            className={`px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer transition ${
              scope === "mine"
                ? "bg-[var(--color-brand)] text-white"
                : "text-[var(--color-text-muted)] hover:text-white"
            }`}
          >
            My Blogs
          </button>
          <button
            type="button"
            onClick={() => setScope("all")}
            className={`px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer transition ${
              scope === "all"
                ? "bg-[var(--color-brand)] text-white"
                : "text-[var(--color-text-muted)] hover:text-white"
            }`}
          >
            All Posts
          </button>
        </div>

        {/* Feed Timeline */}
        <div className="space-y-4">
          {loading ? (
            <div className="bg-[var(--color-card)] border border-[var(--color-border)]/40 rounded-3xl p-6 text-sm text-[var(--color-text-muted)]">
              Loading blogs...
            </div>
          ) : blogs.length === 0 ? (
            <div className="bg-[var(--color-card)] border border-[var(--color-border)]/40 rounded-3xl p-8 text-center text-sm text-[var(--color-text-muted)]">
              No blogs yet. Write your first post above!
            </div>
          ) : (
            blogs.map((blog) => {
              const isOwner = blog.author === user.userId;
              return (
                <article
                  key={blog._id}
                  className="bg-[var(--color-card)] border border-[var(--color-border)]/40 rounded-3xl p-6 shadow-lg space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-[var(--color-brand)] flex items-center justify-center font-bold text-sm text-white shrink-0">
                        {getInitials(blog.authorName, blog.authorEmail)}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-white text-sm">
                            {blog.authorName || blog.authorEmail}
                          </span>
                          {blog.authorRole && (
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--color-input)] border border-[var(--color-border)]/60 text-[var(--color-brand-hover)]">
                              {blog.authorRole}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[var(--color-text-muted)]">
                          {blog.authorEmail} ·{" "}
                          {new Date(blog.createdAt).toLocaleString()}
                        </p>
                      </div>
                    </div>

                    {isOwner && (
                      <button
                        type="button"
                        onClick={() => handleDeleteBlog(blog._id)}
                        className="text-xs font-semibold text-red-300 hover:text-red-200 px-3 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 cursor-pointer transition-colors"
                      >
                        Delete
                      </button>
                    )}
                  </div>

                  {blog.title && (
                    <h2 className="text-lg font-bold text-white">
                      {blog.title}
                    </h2>
                  )}

                  <p className="text-sm text-[var(--color-text-primary)] whitespace-pre-wrap leading-relaxed">
                    {blog.content}
                  </p>
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export default Blog;

