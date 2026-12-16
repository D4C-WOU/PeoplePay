"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  UserRound,
  LockKeyhole,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { Alert, Brand, text } from "@/components/workspace";

export default function Login() {
  const { login } = useAuth(),
    router = useRouter();
  const [busy, start] = useState(false),
    [shown, show] = useState(false),
    [error, set] = useState("");
  return (
    <main className="login">
      <section>
        <Brand />
        <div className="credentials">
          <h1>Welcome back</h1>
          <p>Sign in to your HR and payroll workspace.</p>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (busy) return;
              const d = new FormData(e.currentTarget);
              start(true);
              set("");
              try {
                await login({
                  username: text(d, "username"),
                  password: String(d.get("password")),
                });
                router.replace("/dashboard");
              } catch (e) {
                set(e instanceof Error ? e.message : "Unable to sign in.");
                start(false);
              }
            }}
          >
            <label>
              Username
              <span>
                <UserRound />
                <input
                  name="username"
                  autoComplete="username"
                  required
                  placeholder="Enter your username"
                  autoCapitalize="none"
                />
              </span>
            </label>
            <label>
              Password
              <span>
                <LockKeyhole />
                <input
                  name="password"
                  autoComplete="current-password"
                  required
                  type={shown ? "text" : "password"}
                  placeholder="Enter your password"
                />
                <button
                  className="icon"
                  type="button"
                  aria-label={shown ? "Hide password" : "Show password"}
                  onClick={() => show(!shown)}
                >
                  {shown ? <EyeOff /> : <Eye />}
                </button>
              </span>
            </label>
            <Alert error={error} />
            <button className="primary" disabled={busy}>
              {busy ? "Signing in…" : "Sign in"}
              <ArrowRight />
            </button>
          </form>
          <small>Need access? Contact your HR administrator.</small>
        </div>
        <footer>
          <ShieldCheck />
          Administrator-managed access
        </footer>
      </section>
      <div className="illustration" aria-hidden="true" />
    </main>
  );
}
