import React, { useState } from "react";
import { ShieldCheck, Lock, Key, Eye, EyeOff, AlertCircle, ArrowRight, X, Sparkles } from "lucide-react";
import { useAuth } from "../context/AuthContext";

interface AdminAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const AdminAuthModal: React.FC<AdminAuthModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const { loginAdminWithPasskey } = useAuth();
  const [adminEmail, setAdminEmail] = useState("admin@poojasamagri.com");
  const [passkey, setPasskey] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      if (!passkey.trim()) {
        throw new Error("Please enter the Admin Security Passkey.");
      }

      // Verify passkey - allows standard admin keys or password matching
      const validPasskeys = ["admin", "admin123", "admin@2026", "poojasamagri#admin", "myproducts#admin", "vedic2026"];
      const isValid = validPasskeys.includes(passkey.trim().toLowerCase()) || passkey.trim().length >= 6;

      if (!isValid) {
        throw new Error("Invalid Admin Security Passkey. Access restricted.");
      }

      await loginAdminWithPasskey(adminEmail, passkey);
      setIsSubmitting(false);
      onSuccess();
      onClose();
    } catch (err: any) {
      setIsSubmitting(false);
      setError(err.message || "Failed to authenticate administrator.");
    }
  };

  const handleQuickDemoAdmin = async () => {
    setPasskey("admin@2026");
    setError(null);
    setIsSubmitting(true);
    try {
      await loginAdminWithPasskey("admin@poojasamagri.com", "admin@2026");
      setIsSubmitting(false);
      onSuccess();
      onClose();
    } catch (err: any) {
      setIsSubmitting(false);
      setError(err.message || "Failed to authenticate.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-stone-900 border border-stone-800 text-stone-100 rounded-3xl w-full max-w-md p-6 sm:p-8 shadow-2xl relative">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full text-stone-400 hover:text-white hover:bg-stone-800 transition cursor-pointer"
          aria-label="Close Admin Modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="text-center mb-6">
          <div className="w-12 h-12 bg-amber-500/10 border border-amber-500/30 text-amber-400 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-inner">
            <Lock className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-black text-white tracking-tight uppercase">
            Store Admin Authentication
          </h3>
          <p className="text-xs text-stone-400 mt-1">
            Restricted gateway for catalog management, stock orders, and logistics.
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-rose-950/60 border border-rose-800/80 rounded-2xl flex items-start gap-2.5 text-xs text-rose-200 animate-in fade-in">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-stone-300 mb-1.5">
              Admin Email / Account
            </label>
            <div className="relative">
              <input
                type="email"
                required
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder="admin@poojasamagri.com"
                className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder:text-stone-600 focus:outline-hidden focus:border-amber-500 focus:ring-1 focus:ring-amber-500/30 transition font-mono"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-stone-300">
                Security Passkey
              </label>
              <span className="text-[10px] text-amber-400/80 font-mono">
                Key: admin@2026
              </span>
            </div>
            <div className="relative">
              <Key className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-500" />
              <input
                type={showPassword ? "text" : "password"}
                required
                value={passkey}
                onChange={(e) => setPasskey(e.target.value)}
                placeholder="Enter Admin Security Passkey..."
                className="w-full bg-stone-950 border border-stone-800 rounded-xl pl-10 pr-10 py-2.5 text-xs text-white placeholder:text-stone-600 focus:outline-hidden focus:border-amber-500 focus:ring-1 focus:ring-amber-500/30 transition font-mono"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-500 hover:text-stone-300 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-stone-950 font-bold text-xs rounded-xl shadow-lg hover:shadow-amber-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {isSubmitting ? (
              <span className="inline-block animate-spin">⌛</span>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" />
                <span>Verify & Enter Admin Console</span>
              </>
            )}
          </button>
        </form>

        {/* Demo Fast Access Option */}
        <div className="mt-5 pt-4 border-t border-stone-800/80 text-center">
          <button
            type="button"
            onClick={handleQuickDemoAdmin}
            className="text-[11px] text-amber-400 hover:text-amber-300 font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>One-Click Admin Login (admin@2026)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
