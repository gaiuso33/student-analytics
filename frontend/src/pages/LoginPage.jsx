import { useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import ThemeToggle from "../components/ThemeToggle";
import { useAuth } from "../auth/useAuth";
import { useDemo } from "../hooks/useDemo";

function LoginPage() {
  const { status, signIn, signInDemo } = useAuth();
  const demo = useDemo();
  const location = useLocation();
  const from = location.state?.from ?? "/";
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(null); // null, "form" or "demo"

  if (status === "authed") return <Navigate to={from} replace />;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError("Enter your username and password.");
      return;
    }
    await run("form", () => signIn(username.trim(), password));
  }

  async function run(kind, action) {
    setError("");
    setPending(kind);
    try {
      await action();
    } catch (err) {
      setError(err.message);
      setPending(null);
    }
  }

  return (
    <main className="login">
      <form className="card form login__card" onSubmit={handleSubmit} noValidate>
        <h1>Student analytics</h1>
        <p className="state">Sign in to continue.</p>

        <div className="field">
          <label htmlFor="username">Username</label>
          <input
            id="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            autoCapitalize="none"
            autoFocus
          />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
        </div>

        {error && <p className="state state--error" role="alert">{error}</p>}
        <button type="submit" disabled={Boolean(pending)}>{pending === "form" ? "Signing in…" : "Sign in"}</button>

        {demo.enabled && (
          <div className="login__demo">
            <button
              type="button"
              className="button--ghost"
              disabled={Boolean(pending)}
              aria-describedby="demo-note"
              onClick={() => run("demo", signInDemo)}
            >
              {pending === "demo" ? "Opening the demo…" : "Try the demo"}
            </button>
            <p id="demo-note" className="state">No account needed. Made-up students, view only.</p>
          </div>
        )}
        {demo.slow && <p className="state" role="status">Connecting to the server. This can take up to a minute.</p>}
      </form>
      <div className="login__theme"><ThemeToggle /></div>
    </main>
  );
}

export default LoginPage;
