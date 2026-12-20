import { type FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import logoSvg from "../assets/logo.svg";

export function LoginPage() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedEmail = email.trim();

    if (!trimmedEmail || !password) {
      setError("Please enter your admin email and password.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    setError("");
    setSubmitting(true);

    try {
      // TODO: wire to backend once /admin/auth/login is ready:
      // const { data } = await apiClient.post("/admin/auth/login", {
      //   email: trimmedEmail,
      //   password,
      // });
      // localStorage.setItem("ms_admin_token", data.token);

      localStorage.setItem("ms_admin_token", "preview-token");
      localStorage.setItem("ms_admin_email", trimmedEmail);
      navigate("/dashboard", { replace: true });
    } catch {
      setError("Invalid email or password. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="login-layout">
      <section className="login-brand-panel" aria-label="Maratha Saathi">
        <div className="login-brand-content">
          <img
            src={logoSvg}
            alt="Maratha Saathi"
            className="login-logo-img"
            draggable={false}
          />

          <p className="login-tagline">
            Admin console for managing members, verifications, requests,
            subscriptions and support for the Marathasaathi matrimony app.
          </p>
        </div>
      </section>

      <section className="login-form-panel">
        <div className="login-card">
          <h1 className="login-title">Login</h1>
          <p className="login-subtitle">Use your admin email and password.</p>

          <form className="login-form" onSubmit={handleSubmit} noValidate>
            <div className="login-field">
              <input
                type="email"
                name="email"
                aria-label="E-mail"
                placeholder="E-mail"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError("");
                }}
                className="login-input"
              />
            </div>

            <div className="login-field-password">
              <input
                type="password"
                name="password"
                aria-label="Password"
                placeholder="Password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError("");
                }}
                className="login-input"
              />
            </div>

            {error ? (
              <p className="login-error" role="alert">
                {error}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={submitting}
              className="login-submit"
            >
              {submitting ? "Logging in..." : "Login"}
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}