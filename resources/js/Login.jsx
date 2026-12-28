import React, { useState } from "react";
import { Lock, Mail, Eye, EyeOff, ShieldCheck, ArrowRight } from "lucide-react";
import api from "./api";

export default function Login({ onLogin }) {
  const [email, setEmail] = useState(localStorage.getItem("jf_saved_email") || "");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.post("/login", { email, password });
      localStorage.setItem("jf_token", res.data.token);
      localStorage.setItem("jf_user", JSON.stringify(res.data.user));
      if (remember) {
        localStorage.setItem("jf_saved_email", email);
      } else {
        localStorage.removeItem("jf_saved_email");
      }
      onLogin(res.data.user);
    } catch (err) {
      setError(err.response?.data?.message || "Invalid email or password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#050e20] via-[#0b1d42] to-[#061229] p-4 relative overflow-hidden">
      {/* Decorative Ambient Glows */}
      <div className="absolute -top-24 -left-24 h-80 w-80 rounded-full bg-amber-500/15 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-blue-500/15 blur-3xl pointer-events-none" />

      <div className="w-full max-w-md bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-amber-400/30 overflow-hidden animate-scale-in">
        {/* Top Brand Header */}
        <div className="bg-gradient-to-b from-[#07142e] to-[#0b1d42] px-8 pt-8 pb-7 text-center border-b-2 border-amber-400/60">
          <img
            src="/images/logo.jpeg"
            alt="Jaspreet Finance"
            className="h-20 w-20 mx-auto rounded-2xl object-cover ring-2 ring-amber-400 shadow-xl mb-3"
          />
          <h1 className="text-2xl font-bold text-amber-300 tracking-wide">
            Jaspreet Finance
          </h1>
          <p className="text-xs text-slate-300 mt-1">
            Secure Admin Management Portal • Goraya, Jalandhar
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-8 space-y-5">
          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700 font-medium">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
              Admin Email
            </label>
            <div className="relative">
              <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type="email"
                required
                placeholder="admin@jaspreetfinance.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-3 text-sm focus:border-amber-500 focus:ring-2 focus:ring-amber-200 focus:outline-none transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
              Password
            </label>
            <div className="relative">
              <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type={showPass ? "text" : "password"}
                required
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-300 pl-10 pr-11 py-3 text-sm focus:border-amber-500 focus:ring-2 focus:ring-amber-200 focus:outline-none transition"
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-600"
              >
                {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-600">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="h-4 w-4 rounded accent-[#0b1d42]"
              />
              Remember email
            </label>
            <span className="flex items-center gap-1 text-emerald-600 font-semibold">
              <ShieldCheck className="h-3.5 w-3.5" /> Encrypted Session
            </span>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0b1d42] to-[#132c61] hover:from-[#132c61] hover:to-[#1a3a7a] text-amber-300 font-bold py-3.5 shadow-lg transition-all duration-200 hover:-translate-y-0.5 disabled:opacity-60"
          >
            {loading ? "Signing In..." : "Sign In to Dashboard"}
            {!loading && <ArrowRight className="h-4 w-4" />}
          </button>

          <p className="text-[11px] text-center text-slate-400 pt-1">
            Protected with Laravel Sanctum Token Authentication
          </p>
        </form>
      </div>
    </div>
  );
}
