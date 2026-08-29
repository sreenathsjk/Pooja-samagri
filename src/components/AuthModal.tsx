import React, { useState } from "react";
import { X, Mail, Phone, Lock, User, ArrowRight, ShieldCheck, Check } from "lucide-react";
import { useAuth } from "../context/AuthContext";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose }) => {
  const {
    loginWithEmail,
    registerWithEmail,
    sendPhoneOTP,
    loginWithPhoneOTP,
    quickLoginAsCustomer,
    authPromptMessage,
  } = useAuth();

  const [authMode, setAuthMode] = useState<"email" | "phone">("email");
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");

  // Phone OTP state
  const [phone, setPhone] = useState("+91 98765 43210");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [simulatedCode, setSimulatedCode] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (isRegister) {
        await registerWithEmail(email, password, name);
      } else {
        await loginWithEmail(email, password);
      }
      setLoading(false);
      onClose();
    } catch (err: any) {
      setLoading(false);
      setError(err.message || "Authentication failed. Please check credentials.");
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await sendPhoneOTP(phone);
      setOtpSent(true);
      setSimulatedCode(res.simulatedCode || "789012");
      setOtp(res.simulatedCode || "789012"); // Autofill for convenience
      setLoading(false);
    } catch (err: any) {
      setLoading(false);
      setError(err.message || "Failed to send OTP.");
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await loginWithPhoneOTP(phone, otp, name || undefined);
      setLoading(false);
      onClose();
    } catch (err: any) {
      setLoading(false);
      setError(err.message || "Invalid OTP code.");
    }
  };

  const handleQuickDemo = () => {
    quickLoginAsCustomer();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-3xl border border-stone-200 w-full max-w-md p-6 sm:p-8 shadow-xl relative animate-in fade-in zoom-in-95 duration-200">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-stone-400 hover:text-stone-700 p-1.5 rounded-full hover:bg-stone-100 transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="text-center mb-5">
          <h2 className="text-2xl font-black text-stone-900 tracking-tight uppercase">
            POOJA SAMAGRI
          </h2>
          <p className="text-xs text-stone-500 mt-1">
            {authMode === "email"
              ? isRegister
                ? "Create your customer account"
                : "Sign in to track orders & sacred items"
              : "Sign in with Mobile Number & OTP"}
          </p>
        </div>

        {/* Customer Login Required Alert Banner when adding to bag */}
        {authPromptMessage && (
          <div className="mb-4 p-3 bg-pink-50 border border-pink-200 rounded-2xl flex items-start gap-2.5 text-xs text-pink-950 animate-in fade-in slide-in-from-top-1 duration-200">
            <ShieldCheck className="w-4 h-4 text-[#EC4899] shrink-0 mt-0.5" />
            <div className="flex-1">
              <span className="font-bold text-pink-900 block">Sign In Required to Add to Bag</span>
              <span className="text-stone-600 text-[11px] leading-tight">{authPromptMessage}</span>
            </div>
          </div>
        )}

        {/* Mode Switcher Tabs */}
        <div className="flex border border-stone-200 rounded-xl p-1 bg-stone-50 mb-6 text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              setAuthMode("email");
              setError(null);
            }}
            className={`flex-1 py-2 rounded-lg transition flex items-center justify-center gap-1.5 ${
              authMode === "email"
                ? "bg-white text-stone-900 shadow-2xs"
                : "text-stone-500 hover:text-stone-900"
            }`}
          >
            <Mail className="w-3.5 h-3.5" /> Email & Password
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthMode("phone");
              setError(null);
            }}
            className={`flex-1 py-2 rounded-lg transition flex items-center justify-center gap-1.5 ${
              authMode === "phone"
                ? "bg-white text-stone-900 shadow-2xs"
                : "text-stone-500 hover:text-stone-900"
            }`}
          >
            <Phone className="w-3.5 h-3.5" /> Mobile OTP
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs">
            {error}
          </div>
        )}

        {/* EMAIL AUTH FORM */}
        {authMode === "email" && (
          <form onSubmit={handleEmailAuth} className="space-y-4">
            {isRegister && (
              <div>
                <label className="text-xs font-semibold text-stone-700 block mb-1">Full Name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Aarav Sharma"
                    className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-stone-900 focus:bg-white"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="text-xs font-semibold text-stone-700 block mb-1">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-stone-900 focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-stone-700 block mb-1">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-stone-900 focus:bg-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-stone-900 hover:bg-stone-800 disabled:bg-stone-400 text-white rounded-xl text-xs sm:text-sm font-bold transition flex items-center justify-center gap-2"
            >
              {loading ? "Authenticating..." : isRegister ? "Create Account" : "Sign In"}
            </button>

            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => setIsRegister(!isRegister)}
                className="text-xs text-stone-600 hover:text-stone-900 underline"
              >
                {isRegister
                  ? "Already have an account? Sign in here"
                  : "Don't have an account? Register now"}
              </button>
            </div>
          </form>
        )}

        {/* PHONE OTP AUTH FORM */}
        {authMode === "phone" && (
          <div className="space-y-4">
            {!otpSent ? (
              <form onSubmit={handleSendOtp} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-stone-700 block mb-1">
                    Mobile Number (with Country Code)
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-stone-900 focus:bg-white font-mono"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 bg-stone-900 hover:bg-stone-800 disabled:bg-stone-400 text-white rounded-xl text-xs sm:text-sm font-bold transition flex items-center justify-center gap-2"
                >
                  {loading ? "Sending OTP..." : "Get OTP via SMS"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                {simulatedCode && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900 text-xs flex items-center justify-between">
                    <span>
                      Demo OTP Code: <strong className="font-mono text-sm">{simulatedCode}</strong>
                    </span>
                    <span className="text-[10px] bg-emerald-200/60 px-2 py-0.5 rounded">Auto-filled</span>
                  </div>
                )}

                <div>
                  <label className="text-xs font-semibold text-stone-700 block mb-1">
                    Enter 6-Digit OTP Sent to {phone}
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    placeholder="789012"
                    className="w-full px-3 py-2 text-center text-lg tracking-widest font-mono bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-stone-900 focus:bg-white"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 bg-emerald-700 hover:bg-emerald-800 disabled:bg-stone-400 text-white rounded-xl text-xs sm:text-sm font-bold transition flex items-center justify-center gap-2"
                >
                  {loading ? "Verifying..." : "Verify & Sign In"}
                </button>

                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => setOtpSent(false)}
                    className="text-xs text-stone-500 hover:text-stone-800 underline"
                  >
                    Change Mobile Number
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* Fast Customer Demo Sign In */}
        <div className="mt-6 pt-5 border-t border-stone-100 text-center">
          <button
            type="button"
            id="quick-demo-login-btn"
            onClick={handleQuickDemo}
            className="w-full py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5"
          >
            <ShieldCheck className="w-4 h-4 text-emerald-700" /> One-Click Customer Login (Aarav Sharma)
          </button>
        </div>
      </div>
    </div>
  );
};
