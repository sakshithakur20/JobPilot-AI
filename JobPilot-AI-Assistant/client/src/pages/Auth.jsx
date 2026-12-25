import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { Bot, ArrowRight, Eye, EyeOff } from "lucide-react";
import { GoogleLogin } from "@react-oauth/google";
import { APP_NAME, GOOGLE_CLIENT_ID } from "../config";
import { api } from "../services/api";
import { useAppStore } from "../store/useAppStore";

export default function Auth({ register = false, forgot = false }) {
  const navigate = useNavigate();
  const location = useLocation();
  const token = useAppStore((state) => state.token);
  const setSession = useAppStore((state) => state.setSession);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  if (token) return <Navigate to="/" replace />;

  async function submit(event) {
    event.preventDefault();
    if (forgot) {
      setError("Password reset email is not configured yet. Contact your administrator.");
      return;
    }
    setLoading(true);
    setError("");
    const values = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const result = await api.post(register ? "/auth/register" : "/auth/login", values);
      setSession(result);
      navigate(location.state?.from?.pathname || "/", { replace: true });
    } catch (requestError) {
      setError(requestError.message || "Unable to sign in. Check the server and try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleSuccess(response) {
    if (!response.credential) {
      setError("Google did not return a sign-in credential. Please try again.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const result = await api.post("/auth/google", {
        credential: response.credential,
      });
      setSession(result);
      navigate(location.state?.from?.pathname || "/", { replace: true });
    } catch (requestError) {
      setError(requestError.message || "Google sign-in failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const title = forgot ? "Reset your password" : register ? "Create your account" : "Welcome back";
  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[1.05fr_.95fr]">
      <aside className="relative hidden overflow-hidden bg-[#081225] p-14 text-white lg:flex lg:flex-col">
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-blue-600/25 blur-3xl" />
        <div className="relative flex items-center gap-3 text-xl font-bold">
          <div className="rounded-xl bg-brand p-2"><Bot /></div>{APP_NAME}
        </div>
        <div className="relative my-auto max-w-lg">
          <span className="rounded-full border border-blue-400/20 bg-blue-400/10 px-3 py-1.5 text-xs font-semibold text-blue-200">AI-powered career workspace</span>
          <p className="mt-6 text-5xl font-bold leading-[1.08]">A focused job search, powered by your experience.</p>
          <p className="mt-5 text-lg leading-8 text-slate-300">Find relevant roles, tailor honest applications with local AI, and keep every opportunity organized.</p>
        </div>
        <p className="relative text-sm text-slate-400">You review the work. You stay in control.</p>
      </aside>
      <main className="grid place-items-center p-6 sm:p-10">
        <form onSubmit={submit} className="w-full max-w-md">
          <div className="mb-10 lg:hidden"><b className="flex items-center gap-2 text-xl"><Bot className="text-brand" />{APP_NAME}</b></div>
          <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
          <p className="mt-2 text-slate-500">{forgot ? "Enter your email to request access help." : register ? "Start building a smarter application workflow." : "Sign in to continue to your workspace."}</p>
          {error && <div role="alert" className="mt-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
          <div className="mt-7 space-y-4">
            {register && <label className="block text-sm font-semibold">Full name<input name="name" autoComplete="name" className="input mt-2" required /></label>}
            <label className="block text-sm font-semibold">Email<input name="email" autoComplete="email" className="input mt-2" type="email" required /></label>
            {!forgot && (
              <label className="block text-sm font-semibold">Password
                <span className="relative mt-2 block"><input name="password" autoComplete={register ? "new-password" : "current-password"} className="input pr-11" type={showPassword ? "text" : "password"} required minLength="8" /><button type="button" aria-label="Toggle password visibility" onClick={() => setShowPassword((value) => !value)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></span>
              </label>
            )}
          </div>
          {!register && !forgot && <div className="mt-3 text-right"><Link className="text-sm font-semibold text-brand" to="/forgot-password">Forgot password?</Link></div>}
          <button className="btn-primary mt-6 w-full" disabled={loading}>{loading ? "Please wait…" : forgot ? "Request help" : register ? "Create account" : "Sign in"}<ArrowRight size={16} /></button>
          {!forgot && GOOGLE_CLIENT_ID && (
            <div className="mt-5 flex justify-center">
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={() => setError("Google sign-in was cancelled or could not be completed.")}
                text={register ? "signup_with" : "continue_with"}
                shape="rectangular"
                width="340"
                theme="outline"
                size="large"
              />
            </div>
          )}
          {!forgot && !GOOGLE_CLIENT_ID && (
            <p className="mt-4 text-center text-xs text-slate-400">
              Google sign-in will appear after a Google Client ID is configured.
            </p>
          )}
          <p className="mt-6 text-center text-sm text-slate-500">{forgot ? "Remembered it?" : register ? "Already have an account?" : "New to JobPilot?"} <Link className="font-bold text-brand" to={forgot || register ? "/login" : "/register"}>{forgot || register ? "Sign in" : "Create account"}</Link></p>
        </form>
      </main>
    </div>
  );
}
