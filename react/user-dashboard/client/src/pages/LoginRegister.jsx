import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import OtpInput from "react-otp-input";
import { useUser } from "../context/UserContext";
import { useMessage } from "../context/MessageContext";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3011";
const sceneImage = "/media/graphics/image copy.png";

const ROLE_ROUTES = {
  Admin: "/admin/dashboard",
  Customer: "/customer/dashboard",
  Client: "/client/dashboard",
};

const getRoleRoute = (role) => ROLE_ROUTES[role] || "/dashboard";

const inputClass =
  "w-full rounded-xl bg-[var(--color-input)] border border-[var(--color-border)]/60 px-4 py-3 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:border-[var(--color-brand-hover)] focus:ring-2 focus:ring-[var(--color-brand)]/30 transition";

const labelClass =
  "block text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)] mb-1.5";

const LoginRegister = () => {
  const navigate = useNavigate();
  const { user, HandleUserLogin } = useUser();
  const { triggerMessage } = useMessage();

  const [isLoginMode, setIsLoginMode] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState("");
  const [otpScreen, setOtpScreen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState("");

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    phone: "",
    dob: "",
    gender: "",
    role: "",
  });

  if (user.isLogin) {
    return <Navigate to={getRoleRoute(user.role)} replace />;
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormError("");
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");

    if (!formData.email.trim()) {
      const msg = "Please enter your email address.";
      setFormError(msg);
      triggerMessage("error", msg);
      return;
    }

    if (!formData.password) {
      const msg = "Please enter your password.";
      setFormError(msg);
      triggerMessage("error", msg);
      return;
    }

    if (!formData.role) {
      const msg = "Please select a role.";
      setFormError(msg);
      triggerMessage("error", msg);
      return;
    }

    setLoading(true);
    try {
      if (isLoginMode) {
        const res = await fetch(`${API_URL}/api/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: formData.email.trim(),
            password: formData.password,
            role: formData.role,
          }),
        });

        const data = await res.json().catch(() => ({}));

        if (!res.ok) {
          const msg = data.message || "Login failed.";
          setFormError(msg);
          triggerMessage("error", msg);
          return;
        }

        HandleUserLogin(data.token, data.user);
        triggerMessage("success", data.message || "Login successful!");
        navigate(data.redirectTo || getRoleRoute(data.user?.role), {
          replace: true,
        });
        return;
      }

      const res = await fetch(`${API_URL}/send-email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "register",
          email: formData.email.trim(),
          password: formData.password,
          firstName: formData.firstName.trim(),
          lastName: formData.lastName.trim(),
          phone: formData.phone.trim(),
          dob: formData.dob,
          gender: formData.gender,
          role: formData.role,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        const msg = data.message || "Failed to send OTP.";
        setFormError(msg);
        triggerMessage("error", msg);
        return;
      }

      triggerMessage("success", data.message || "OTP sent to your email!");
      setOtpScreen(true);
    } catch {
      const msg = "Unable to reach server. Make sure backend (port 3011) is running.";
      setFormError(msg);
      triggerMessage("error", msg);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setFormError("");

    if (otp.length !== 4) {
      const msg = "Please enter the 4-digit OTP.";
      setFormError(msg);
      triggerMessage("warning", msg);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/validate-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: formData.email.trim(),
          otp,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        const msg = data.message || "Invalid or expired OTP.";
        setFormError(msg);
        triggerMessage("error", msg);
        return;
      }

      HandleUserLogin(data.token, data.user);
      triggerMessage("success", data.message || "Verified successfully!");
      navigate(data.redirectTo || getRoleRoute(data.user?.role), {
        replace: true,
      });
    } catch {
      const msg = "Verification failed. Please try again.";
      setFormError(msg);
      triggerMessage("error", msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[var(--color-shadow)] flex items-center justify-center p-4 sm:p-6 lg:p-10">
      <div className="w-full max-w-5xl bg-[var(--color-card)] border border-[var(--color-border)]/40 rounded-3xl shadow-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-2">
        {/* Left Visual Panel */}
        <div className="relative hidden lg:block min-h-[580px] bg-[var(--color-input)]">
          <img
            src={sceneImage}
            alt="Dashboard preview"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[var(--color-shadow)]/90 via-[var(--color-shadow)]/20 to-transparent" />
          <div className="absolute bottom-8 left-8 right-8">
            <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-[var(--color-brand)]/80 text-white mb-3 backdrop-blur-sm">
              {isLoginMode ? "Direct JWT Login" : "JWT + OTP Registration"}
            </span>
            <h2 className="text-2xl font-bold text-white leading-snug">
              Secure access to your personal dashboard.
            </h2>
            <p className="text-sm text-[var(--color-text-muted)] mt-1">
              {isLoginMode
                ? "Sign in directly using your email, password, and role."
                : "Verify your email with a one-time code to complete registration."}
            </p>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="p-6 sm:p-10 lg:p-12 flex flex-col justify-center">
          {!otpScreen && (
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[var(--color-input)] border border-[var(--color-border)]/40 mb-6">
              <button
                type="button"
                onClick={() => {
                  setFormError("");
                  setIsLoginMode(false);
                }}
                className={`py-2.5 rounded-lg text-sm font-semibold transition cursor-pointer ${
                  !isLoginMode
                    ? "bg-[var(--color-brand)] text-white shadow"
                    : "text-[var(--color-text-muted)] hover:text-white"
                }`}
              >
                Register
              </button>
              <button
                type="button"
                onClick={() => {
                  setFormError("");
                  setIsLoginMode(true);
                }}
                className={`py-2.5 rounded-lg text-sm font-semibold transition cursor-pointer ${
                  isLoginMode
                    ? "bg-[var(--color-brand)] text-white shadow"
                    : "text-[var(--color-text-muted)] hover:text-white"
                }`}
              >
                Login
              </button>
            </div>
          )}

          <div className="mb-7">
            <h1 className="text-3xl sm:text-4xl font-bold text-[var(--color-text-primary)] tracking-tight">
              {otpScreen
                ? "Verify Your Email"
                : isLoginMode
                  ? "Welcome Back"
                  : "Create An Account"}
            </h1>

            {!otpScreen && (
              <p className="mt-2 text-sm text-[var(--color-text-muted)]">
                {isLoginMode
                  ? "Don't have an account?"
                  : "Already have an account?"}{" "}
                <button
                  type="button"
                  onClick={() => {
                    setFormError("");
                    setIsLoginMode((prev) => !prev);
                  }}
                  className="font-semibold text-[var(--color-brand-hover)] hover:text-white underline underline-offset-4 cursor-pointer transition-colors"
                >
                  {isLoginMode ? "Register" : "Login"}
                </button>
              </p>
            )}
          </div>

          {!otpScreen ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              {!isLoginMode && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="firstName" className={labelClass}>
                      First Name
                    </label>
                    <input
                      id="firstName"
                      name="firstName"
                      type="text"
                      value={formData.firstName}
                      onChange={handleChange}
                      placeholder="John"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="lastName" className={labelClass}>
                      Last Name
                    </label>
                    <input
                      id="lastName"
                      name="lastName"
                      type="text"
                      value={formData.lastName}
                      onChange={handleChange}
                      placeholder="Doe"
                      className={inputClass}
                    />
                  </div>
                </div>
              )}

              <div
                className={
                  isLoginMode
                    ? "grid grid-cols-1 gap-4"
                    : "grid grid-cols-1 sm:grid-cols-2 gap-4"
                }
              >
                <div>
                  <label htmlFor="email" className={labelClass}>
                    Email Address
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    required
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="you@example.com"
                    className={inputClass}
                  />
                </div>

                {!isLoginMode && (
                  <div>
                    <label htmlFor="phone" className={labelClass}>
                      Phone Number
                    </label>
                    <input
                      id="phone"
                      name="phone"
                      type="tel"
                      value={formData.phone}
                      onChange={handleChange}
                      placeholder="+91 98765 43210"
                      className={inputClass}
                    />
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="password" className={labelClass}>
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    required
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Enter your password"
                    className={`${inputClass} pr-16`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[var(--color-text-muted)] hover:text-white cursor-pointer"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              {!isLoginMode && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                  <div>
                    <label htmlFor="dob" className={labelClass}>
                      Date of Birth
                    </label>
                    <input
                      id="dob"
                      name="dob"
                      type="date"
                      value={formData.dob}
                      onChange={handleChange}
                      className={`${inputClass} [color-scheme:dark]`}
                    />
                  </div>

                  <div>
                    <span className={labelClass}>Gender</span>
                    <div className="grid grid-cols-2 gap-2.5">
                      {["Male", "Female"].map((option) => {
                        const selected = formData.gender === option;
                        return (
                          <label
                            key={option}
                            htmlFor={`gender-${option.toLowerCase()}`}
                            className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-medium cursor-pointer transition ${
                              selected
                                ? "bg-[var(--color-brand)]/25 border-[var(--color-brand-hover)] text-white"
                                : "bg-[var(--color-input)] border-[var(--color-border)]/60 text-[var(--color-text-muted)] hover:text-white"
                            }`}
                          >
                            <input
                              id={`gender-${option.toLowerCase()}`}
                              name="gender"
                              type="radio"
                              value={option}
                              checked={selected}
                              onChange={handleChange}
                              className="sr-only"
                            />
                            {option}
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="role" className={labelClass}>
                  Role
                </label>
                <select
                  id="role"
                  name="role"
                  required
                  value={formData.role}
                  onChange={handleChange}
                  className={`${inputClass} [color-scheme:dark] cursor-pointer`}
                >
                  <option value="">Select Role</option>
                  <option value="Admin">Admin</option>
                  <option value="Customer">Customer</option>
                  <option value="Client">Client</option>
                </select>
              </div>

              {formError && (
                <div className="rounded-xl bg-red-500/15 border border-red-400/50 px-4 py-3 text-sm text-red-200">
                  {formError}
                </div>
              )}

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 px-6 rounded-xl bg-[var(--color-brand)] hover:bg-[var(--color-brand-hover)] text-white font-semibold text-sm shadow-lg shadow-[var(--color-brand-deep)]/40 transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {loading
                    ? isLoginMode
                      ? "Logging in..."
                      : "Sending OTP..."
                    : isLoginMode
                      ? "Login"
                      : "Register & Send OTP"}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-6">
              <p className="text-sm text-[var(--color-text-muted)] leading-relaxed">
                Enter the 4-digit verification code sent to{" "}
                <span className="text-white font-semibold">
                  {formData.email}
                </span>
              </p>

              <div className="flex justify-start">
                <OtpInput
                  value={otp}
                  onChange={setOtp}
                  numInputs={4}
                  renderSeparator={
                    <span className="text-[var(--color-text-muted)] mx-2">-</span>
                  }
                  renderInput={(props) => (
                    <input
                      {...props}
                      style={{
                        ...props.style,
                        width: "3.5rem",
                        height: "3.5rem",
                      }}
                      className="rounded-xl bg-[var(--color-input)] border border-[var(--color-border)] text-white text-xl font-bold text-center focus:outline-none focus:border-[var(--color-brand-hover)] focus:ring-2 focus:ring-[var(--color-brand)]/40 transition"
                    />
                  )}
                />
              </div>

              {formError && (
                <div className="rounded-xl bg-red-500/15 border border-red-400/50 px-4 py-3 text-sm text-red-200">
                  {formError}
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-3.5 px-6 rounded-xl bg-[var(--color-brand)] hover:bg-[var(--color-brand-hover)] text-white font-semibold text-sm shadow-lg shadow-[var(--color-brand-deep)]/40 transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {loading ? "Verifying..." : "Verify OTP"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFormError("");
                    setOtp("");
                    setOtpScreen(false);
                  }}
                  className="py-3.5 px-6 rounded-xl bg-[var(--color-input)] hover:bg-[var(--color-border)]/50 border border-[var(--color-border)]/60 text-white font-semibold text-sm transition cursor-pointer"
                >
                  Back
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default LoginRegister;
