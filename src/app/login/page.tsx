"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { authApi, refreshAccessToken } from "@/lib/api";
import { getAccessToken, setAccessToken, setStoredUser } from "@/lib/storage";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const validateSession = async () => {
      if (getAccessToken()) {
        router.replace("/dashboard");
        return;
      }

      const refreshed = await refreshAccessToken();
      if (refreshed) {
        router.replace("/dashboard");
      }
    };

    void validateSession();
  }, [router]);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);

    try {
      const response = await authApi.login({ email, password });
      setAccessToken(response.accessToken);
      setStoredUser(response.user);
      toast.success("Welcome back");
      router.replace("/dashboard");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Login failed";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="nebula-shell">
      <div className="nebula-ambient nebula-ambient-a" />
      <div className="nebula-ambient nebula-ambient-b" />

      <section className="nebula-card-wrap">
        <article className="nebula-card">
          <header className="nebula-header">
            <p className="nebula-brand">Task Management</p>
            <h1>Login to your workspace.</h1>
            <p className="nebula-subtitle">
              Access your task dashboard, continue your session with refresh tokens,
              and manage work from one place.
            </p>
          </header>

          <form onSubmit={onSubmit} className="nebula-form">
            <label className="nebula-input-wrap">
              <span className="nebula-input-icon" aria-hidden="true">
                @
              </span>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                placeholder="Email address"
                autoComplete="email"
              />
            </label>

            <label className="nebula-input-wrap">
              <span className="nebula-input-icon" aria-hidden="true">
                *
              </span>
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                minLength={8}
                placeholder="Password"
                autoComplete="current-password"
              />
            </label>

            <button type="submit" disabled={submitting} className="nebula-submit">
              {submitting ? "Signing in..." : "Login"}
            </button>
          </form>

          <p className="nebula-register">
            Need an account? <Link href="/register">Register</Link>
          </p>
        </article>
      </section>

      <p className="nebula-footer">Responsive frontend for the assessment scope</p>
    </main>
  );
}
