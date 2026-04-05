"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { authApi } from "@/lib/api";
import { setAccessToken, setStoredUser } from "@/lib/storage";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);

    try {
      const response = await authApi.register({ name, email, password });
      setAccessToken(response.accessToken);
      setStoredUser(response.user);
      toast.success("Account created successfully");
      router.replace("/dashboard");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Registration failed";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="lumina-shell">
      <div className="lumina-nebula lumina-nebula-a" />
      <div className="lumina-nebula lumina-nebula-b" />
      <div className="lumina-nebula-word" aria-hidden="true">
        TASKS
      </div>

      <header className="lumina-topbar">
        <p className="lumina-brand">Task Management</p>
      </header>

      <section className="lumina-main">
        <article className="lumina-card">
          <header className="lumina-head">
            <h1>Create Account</h1>
            <p>Register to access your personal task dashboard.</p>
          </header>

          <form onSubmit={onSubmit} className="lumina-form">
            <label className="lumina-field">
              <span>Name</span>
              <input
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
                minLength={2}
                placeholder="Enter your name"
              />
            </label>

            <label className="lumina-field">
              <span>Email</span>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                placeholder="name@example.com"
              />
            </label>

            <label className="lumina-field">
              <span>Password</span>
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                minLength={8}
                placeholder="Create a password"
              />
            </label>

            <button type="submit" disabled={submitting} className="lumina-submit">
              {submitting ? "Creating..." : "Register"}
            </button>
          </form>

          <p className="lumina-login-link">
            Already have an account? <Link href="/login">Login</Link>
          </p>
        </article>
      </section>
    </main>
  );
}
