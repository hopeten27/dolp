import React, { useState, useContext, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { message, Typography } from "antd";
import { SunOutlined, MoonOutlined } from "@ant-design/icons";
import { AuthContext } from "../context/AuthContext";
import api from "../api";
import { useTheme } from "../context/ThemeContext";
import ParticlesBackground from "./ParticlesBackground";
import BlueBLogoLight from "../assets/BlueBLogo.svg";
import BlueBLogoDark from "../assets/BlueBLogoBlack.svg";
import "../styles/login.css";
const { Title, Text } = Typography;
const Login = () => {
  const { isDarkMode, setIsDarkMode } = useTheme();
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({ username: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    document.body.style.backgroundColor = isDarkMode ? "#121212" : "#f5f8ff";
  }, [isDarkMode]);

  const handleThemeToggle = () => {
    setIsDarkMode((prev) => !prev);
  };

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const response = await api.post("/login/", {
        username: formData.username,
        password: formData.password,
      });
      login(response.data);
      navigate("/", { replace: true });
    } catch (error) {
      console.error("Login error:", error);
      console.error("Error response:", error.response?.data);

      let errorMessage = "Login failed. Please check your credentials.";

      if (error.response?.data) {
        const data = error.response.data;
        errorMessage =
          data.error || data.detail || data.message || errorMessage;
      }

      if (error.response?.status === 403 && !error.response?.data?.error) {
        errorMessage =
          "Your account has been deactivated. Please contact the administrator.";
      }

      message.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Particles background */}
      <ParticlesBackground isDarkMode={isDarkMode} />
      {/* Subtle dark overlay for contrast over particles */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: isDarkMode
            ? "linear-gradient(120deg, rgba(2,6,23,0.75) 0%, rgba(15,23,42,0.55) 50%, rgba(30,41,59,0.35) 100%)"
            : "linear-gradient(120deg, rgba(76, 201, 254,0.7) 0%, rgba(37,99,235,0.1) 50%, rgba(59,130,246,0.18) 100%)",
        }}
      />

      {/* Top Controls */}
      {/* Theme Toggle */}
      <div className="theme-toggle-container" style={{ zIndex: 50 }}>
        <div
          className="theme-toggle"
          onClick={handleThemeToggle}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              handleThemeToggle();
            }
          }}
        >
          {isDarkMode ? (
            <SunOutlined className="theme-icon" />
          ) : (
            <MoonOutlined className="theme-icon" />
          )}
        </div>
      </div>

      <div className="relative z-10 flex min-h-screen">
        {/* Left Side - Branding */}
        <div className="flex-1 hidden lg:flex items-center justify-center p-10">
          <div
            className={
              "max-w-md text-center " +
              (isDarkMode ? "text-white/95" : "text-slate-800")
            }
          >
            <div className="mb-8">
              {/* System Title */}
              <div
                className="system-title-container xl:ml-24"
                style={{ alignItems: "center", textAlign: "center" }}
              >
                <img
                  src={isDarkMode ? BlueBLogoDark : BlueBLogoLight}
                  alt="Incident Tracking System Logo"
                  style={{ width: '400px', height: 'auto', maxWidth: '100%' }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Side - Login Form */}
        <div className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:mr-44">
          <div className="w-full max-w-md">
            <div
              className={
                (isDarkMode
                  ? "bg-white/10 border-white/15 shadow-2xl shadow-slate-900/30"
                  : "bg-white/50 border-slate-200 shadow-xl") +
                " backdrop-blur-xl rounded-2xl p-8 sm:p-9 border"
              }
            >
              <div className="text-center mb-8">
                <h2
                  className={
                    "text-2xl font-bold mb-1 " +
                    (isDarkMode ? "text-white" : "text-slate-900")
                  }
                >
                  Welcome Back
                </h2>
                <p
                  className={isDarkMode ? "text-gray-300/90" : "text-slate-600"}
                >
                  Sign in to access your dashboard
                </p>
              </div>

              <form className="space-y-5" onSubmit={handleSubmit}>
                <div className="relative">
                  <label
                    htmlFor="username"
                    className={
                      "block text-sm font-medium mb-2 " +
                      (isDarkMode ? "text-gray-200" : "text-slate-700")
                    }
                  >
                    Username
                  </label>
                  <div className="relative">
                    <span
                      className={
                        "pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 " +
                        (isDarkMode ? "text-white/60" : "text-slate-500")
                      }
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-5 w-5"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                      >
                        <path
                          fillRule="evenodd"
                          d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </span>
                    <input
                      id="username"
                      name="username"
                      type="text"
                      required
                      value={formData.username}
                      onChange={handleInputChange}
                      className={
                        (isDarkMode
                          ? "bg-white/10 border-white/20 !text-white placeholder-gray-400 focus:ring-blue-400"
                          : "bg-white border-slate-300 text-slate-900 placeholder-slate-400 focus:ring-blue-500") +
                        " w-full pl-10 pr-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:border-transparent"
                      }
                      placeholder="Enter your username"
                    />
                  </div>
                </div>

                <div className="relative">
                  <label
                    htmlFor="password"
                    className={
                      "block text-sm font-medium mb-2 " +
                      (isDarkMode ? "text-gray-200" : "text-slate-700")
                    }
                  >
                    Password
                  </label>
                  <div className="relative">
                    <span
                      className={
                        "pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 " +
                        (isDarkMode ? "text-white/60" : "text-slate-500")
                      }
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-5 w-5"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                      >
                        <path
                          fillRule="evenodd"
                          d="M12 2a6 6 0 00-6 6v2H5a1 1 0 00-1 1v8a3 3 0 003 3h10a3 3 0 003-3v-8a1 1 0 00-1-1h-1V8a6 6 0 00-6-6zm4 8V8a4 4 0 00-8 0v2h8z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </span>
                    <input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      required
                      value={formData.password}
                      onChange={handleInputChange}
                      className={
                        (isDarkMode
                          ? "bg-white/10 border-white/20 !text-white placeholder-gray-400 focus:ring-blue-400"
                          : "bg-white border-slate-300 text-slate-900 placeholder-slate-400 focus:ring-blue-500") +
                        " w-full pl-10 pr-12 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:border-transparent"
                      }
                      placeholder="Enter your password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className={
                        "absolute inset-y-0 right-0 flex items-center pr-3 cursor-pointer " +
                        (isDarkMode
                          ? "text-white/60 hover:text-white/80"
                          : "text-slate-500 hover:text-slate-700")
                      }
                    >
                      {showPassword ? (
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className="h-5 w-5"
                          viewBox="0 0 24 24"
                          fill="currentColor"
                        >
                          <path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z" />
                        </svg>
                      ) : (
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className="h-5 w-5"
                          viewBox="0 0 24 24"
                          fill="currentColor"
                        >
                          <path d="M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46C3.08 8.3 1.78 10.02 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2zm4.31-.78l3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01z" />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-center">
                  <Link
                    to="/forgot-password"
                    className={
                      "text-sm font-medium " +
                      (isDarkMode
                        ? "text-blue-300 hover:text-blue-200"
                        : "text-blue-600 hover:text-blue-700")
                    }
                  >
                    Forgot password?
                  </Link>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3.5 px-4 bg-gradient-to-r from-blue-600 to-cyan-500 font-semibold rounded-lg hover:from-blue-700 hover:to-cyan-600 focus:outline-none focus:ring-2 focus:ring-blue-400 transition-all shadow-lg shadow-cyan-500/20 disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center"
                  style={{ color: "#ffffff" }}
                >
                  {isLoading ? (
                    <>
                      <svg
                        className="animate-spin -ml-1 mr-3 h-5 w-5"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        ></circle>
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="m4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        ></path>
                      </svg>
                      Signing In...
                    </>
                  ) : (
                    "Sign In"
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
export default Login;
