"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { LogIn, LogOut, ShieldCheck, UserPlus } from "lucide-react";
import { apiFetch, type AuthUser } from "@/lib/api";
import { useI18n } from "@/lib/i18n";

export default function LoginPage() {
  const { t } = useI18n();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [user, setUser] = useState<AuthUser | null>(null);
  const [login, setLogin] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const token = window.localStorage.getItem("ugcc_user_token") || window.localStorage.getItem("ugcc_admin_token");
    if (!token) return;
    apiFetch<AuthUser>("/api/v1/auth/me", { headers: { Authorization: `Bearer ${token}` } })
      .then(setUser)
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      const endpoint = mode === "login" ? "/api/v1/auth/login" : "/api/v1/auth/register";
      const body =
        mode === "login"
          ? { login, password }
          : { username, email, full_name: fullName, password };
      const res = await apiFetch<{ access_token: string; user: AuthUser }>(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      window.localStorage.setItem("ugcc_user_token", res.access_token);
      if (res.user.role === "admin" || res.user.role === "priest") {
        window.localStorage.setItem("ugcc_admin_token", res.access_token);
      }
      setUser(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    }
  };

  const handleLogout = () => {
    window.localStorage.removeItem("ugcc_user_token");
    window.localStorage.removeItem("ugcc_admin_token");
    setUser(null);
  };

  if (user) {
    return (
      <div className="mx-auto max-w-md space-y-4 rounded-3xl border border-borderWarm bg-white p-8 shadow-md">
        <p className="text-xs font-bold uppercase tracking-wider text-gold">{user.role}</p>
        <h1 className="font-serif-title text-2xl font-bold text-navy">{user.full_name}</h1>
        <p className="text-sm text-slate-600">
          @{user.username} · {user.email}
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          {(user.role === "admin" || user.role === "priest") && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 rounded-full bg-navy px-5 py-2.5 text-xs font-semibold text-white"
            >
              <ShieldCheck className="h-4 w-4 text-goldLight" />
              {t("Відкрити Адмін-панель", "Open Clergy Admin")}
            </Link>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-full border border-borderWarm px-5 py-2.5 text-xs font-semibold text-navy"
          >
            <LogOut className="h-4 w-4" />
            {t("Вийти", "Sign Out")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md rounded-3xl border border-borderWarm bg-white p-8 shadow-md">
      <div className="mb-5 flex gap-2 rounded-xl bg-parchment p-1">
        <button
          type="button"
          onClick={() => setMode("login")}
          className={`flex-1 rounded-lg py-2 text-xs font-bold ${
            mode === "login" ? "bg-navy text-white" : "text-slate-600"
          }`}
        >
          {t("Вхід (логін і пароль)", "Sign In")}
        </button>
        <button
          type="button"
          onClick={() => setMode("register")}
          className={`flex-1 rounded-lg py-2 text-xs font-bold ${
            mode === "register" ? "bg-navy text-white" : "text-slate-600"
          }`}
        >
          {t("Реєстрація", "Register")}
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === "login" ? (
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              {t("Логін або Email", "Username or Email")}
            </label>
            <input
              type="text"
              required
              value={login}
              onChange={(e) => setLogin(e.target.value)}
              placeholder="parishioner / priest / admin"
              className="mt-1 w-full rounded-xl border border-borderWarm bg-parchment px-3.5 py-2.5 text-sm"
            />
          </div>
        ) : (
          <>
            <div>
              <label className="block text-xs font-semibold text-slate-600">
                {t("Логін (username)", "Username")}
              </label>
              <input
                type="text"
                required
                minLength={3}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="mt-1 w-full rounded-xl border border-borderWarm bg-parchment px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-xl border border-borderWarm bg-parchment px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600">
                {t("Ім’я та прізвище", "Full Name")}
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-borderWarm bg-parchment px-3.5 py-2.5 text-sm"
              />
            </div>
          </>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-600">
            {t("Пароль", "Password")}
          </label>
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-xl border border-borderWarm bg-parchment px-3.5 py-2.5 text-sm"
          />
        </div>

        {error && <p className="text-xs font-semibold text-liveRed">{error}</p>}

        <button
          type="submit"
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-navy py-3 text-sm font-semibold text-white hover:bg-navyLight"
        >
          {mode === "login" ? <LogIn className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
          {mode === "login" ? t("Увійти", "Sign In") : t("Створити акаунт", "Create Account")}
        </button>
      </form>
    </div>
  );
}
