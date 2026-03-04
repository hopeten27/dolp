import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { message, Typography, notification } from 'antd';
import { SunOutlined, MoonOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import { useTheme } from '../context/ThemeContext';
import ParticlesBackground from './ParticlesBackground';
import BluBLogo from '../assets/BluBLogo';
import { publicApi } from '../api';
import '../styles/login.css';

const { Title } = Typography;

const ForgotPasswordPage = () => {
  const navigate = useNavigate();
  const { isDarkMode, setIsDarkMode } = useTheme();
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState('');

  useEffect(() => {
    document.body.style.backgroundColor = isDarkMode ? '#121212' : '#f5f8ff';
  }, [isDarkMode]);

  const handleThemeToggle = () => {
    setIsDarkMode((prev) => !prev);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) {
      message.error('Please enter your email address.');
      return;
    }
    
    setIsLoading(true);
    try {
      await publicApi.post('/forgot-password/', { email });
      notification.success({
        message: 'Success',
        description: 'Password reset link has been sent to your email. Please check your inbox (including spam/junk folder).',
        duration: 5,
      });
      setTimeout(() => navigate('/login'), 3000);
    } catch (error) {
      message.error(error.response?.data?.error || 'Failed to send reset email.');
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
              <div
                className="system-title-container xl:ml-24"
                style={{ alignItems: "center", textAlign: "center" }}
              >
                <BluBLogo width={320} height={100} isDarkMode={isDarkMode} />
                <Title level={3} style={{ marginTop: "1rem", color: isDarkMode ? "#9BB4C0" : "#1A3D64" }}>
                  Incident Tracking System
                </Title>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side - Forgot Password Form */}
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
                  Forgot Password
                </h2>
                <p
                  className={isDarkMode ? "text-gray-300/90" : "text-slate-600"}
                >
                  Enter your email to reset your password
                </p>
              </div>

              <form className="space-y-5" onSubmit={handleSubmit}>
                <div className="relative">
                  <label
                    htmlFor="email"
                    className={
                      "block text-sm font-medium mb-2 " +
                      (isDarkMode ? "text-gray-200" : "text-slate-700")
                    }
                  >
                    Email Address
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
                        <path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z" />
                      </svg>
                    </span>
                    <input
                      id="email"
                      name="email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={
                        (isDarkMode
                          ? "bg-white/10 border-white/20 !text-white placeholder-gray-400 focus:ring-blue-400"
                          : "bg-white border-slate-300 text-slate-900 placeholder-slate-400 focus:ring-blue-500") +
                        " w-full pl-10 pr-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:border-transparent"
                      }
                      placeholder="Enter your email address"
                    />
                  </div>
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
                      Sending...
                    </>
                  ) : (
                    "Send Reset Link"
                  )}
                </button>

                <div className="text-center">
                  <Link
                    to="/login"
                    className={
                      "inline-flex items-center text-sm font-medium mt-3 " +
                      (isDarkMode
                        ? "text-blue-300 hover:text-blue-200"
                        : "text-blue-600 hover:text-blue-700")
                    }
                  >
                    <ArrowLeftOutlined className="mr-2" />
                    Back to Login
                  </Link>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;