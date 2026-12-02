"use client";
// Real staff accounts (Supabase Auth): email + password, forgot/reset
// password, invite acceptance, and optional two-factor (authenticator app).
import { useEffect, useState } from "react";
import { useNavigate } from "@/lib/router";
import { ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "../lib/supabase";
import { Button, Field, Input, Spinner } from "./ui";

const Shell = ({ children }) => (
  <div className="min-h-[100svh] grid place-items-center px-6 bg-[#08090a] font-sans">
    <div className="w-full max-w-sm rounded-xl border border-[#24272D] bg-[#0d0f11] p-8 space-y-4">
      <img src="/brand/logo.png" alt="Streetify" className="h-12 mb-2" />
      {children}
    </div>
  </div>
);

export function Login() {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const login = async (e) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) toast.error(error.message === "Invalid login credentials" ? "Wrong email or password." : error.message);
  };
  const forgot = async (e) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/adminsawab/reset` });
    setBusy(false);
    if (error) return toast.error(error.message);
    setSent(true);
  };

  if (mode === "forgot") {
    return (
      <Shell>
        <div><h1 className="text-xl font-semibold text-[#ECEEF1]">Reset your password</h1><p className="text-sm text-[#9AA0AA] mt-1">We'll email you a link to set a new one.</p></div>
        {sent ? <p className="text-sm text-emerald-300">If {email} has a staff account, a reset link is on its way. Check your inbox and spam.</p> : (
          <form onSubmit={forgot} className="space-y-4">
            <Input type="email" autoFocus placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <Button variant="primary" className="w-full" loading={busy} disabled={!email}>Send reset link</Button>
          </form>
        )}
        <button onClick={() => { setMode("login"); setSent(false); }} className="text-xs text-[#9AA0AA] hover:text-[#ECEEF1]">← Back to log in</button>
      </Shell>
    );
  }

  return (
    <Shell>
      <div><h1 className="text-xl font-semibold text-[#ECEEF1]">Log in to your store</h1><p className="text-sm text-[#9AA0AA] mt-1">Use the staff account the store owner gave you.</p></div>
      <form onSubmit={login} className="space-y-4">
        <Input type="email" autoComplete="username" autoFocus placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Input type="password" autoComplete="current-password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <Button variant="primary" className="w-full" loading={busy} disabled={!email || !password}>Log in</Button>
      </form>
      <button onClick={() => setMode("forgot")} className="text-xs text-[#9AA0AA] hover:text-[#ECEEF1]">Forgot password?</button>
    </Shell>
  );
}

/** Second step when the account has 2FA turned on. */
export function MfaChallenge({ onDone }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const verify = async (e) => {
    e.preventDefault();
    setBusy(true);
    const { data: f } = await supabase.auth.mfa.listFactors();
    const factor = f?.totp?.find((x) => x.status === "verified");
    if (!factor) { setBusy(false); return onDone(); }
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code: code.trim() });
    setBusy(false);
    if (error) return toast.error("That code didn't work. Try the newest one.");
    onDone();
  };
  return (
    <Shell>
      <div className="flex items-center gap-2"><ShieldCheck className="w-5 h-5 text-emerald-300" /><h1 className="text-xl font-semibold text-[#ECEEF1]">Two-factor check</h1></div>
      <p className="text-sm text-[#9AA0AA]">Enter the 6-digit code from your authenticator app.</p>
      <form onSubmit={verify} className="space-y-4">
        <Input autoFocus inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} className="text-center font-mono text-lg tracking-[0.4em]" />
        <Button variant="primary" className="w-full" loading={busy} disabled={code.length !== 6}>Verify</Button>
      </form>
      <button onClick={() => supabase.auth.signOut()} className="text-xs text-[#9AA0AA] hover:text-[#ECEEF1]">Use a different account</button>
    </Shell>
  );
}

/**
 * /adminsawab/reset — lands here from "forgot password" and staff invite emails.
 * Supports both Supabase's default links (#access_token…) and the
 * custom template links (?token_hash=…&type=recovery|invite) from the README,
 * which keep your Supabase address out of emails.
 */
export function ResetPassword() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(null);
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const tokenHash = q.get("token_hash");
    const type = q.get("type");
    (async () => {
      if (tokenHash && type) {
        const { error: e } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
        if (e) return setError("This link has expired or was already used. Ask for a new one.");
      }
      const { data } = await supabase.auth.getSession();
      if (!data.session) return setError("This link has expired or was already used. Ask for a new one.");
      setReady(true);
    })();
  }, []);

  const save = async (e) => {
    e.preventDefault();
    if (pw.length < 10) return toast.error("Use at least 10 characters.");
    if (pw !== pw2) return toast.error("Passwords don't match.");
    setBusy(true);
    const { error: err } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (err) return toast.error(err.message);
    toast.success("Password set. You're logged in.");
    navigate("/adminsawab", { replace: true });
  };

  return (
    <Shell>
      <h1 className="text-xl font-semibold text-[#ECEEF1]">Set your password</h1>
      {error ? <p className="text-sm text-red-300">{error}</p> : !ready ? <div className="py-6 grid place-items-center"><Spinner /></div> : (
        <form onSubmit={save} className="space-y-4">
          <Field label="New password" hint="At least 10 characters."><Input type="password" autoComplete="new-password" autoFocus value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
          <Field label="Confirm password"><Input type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} /></Field>
          <Button variant="primary" className="w-full" loading={busy}>Save password</Button>
        </form>
      )}
      <button onClick={() => navigate("/adminsawab")} className="text-xs text-[#9AA0AA] hover:text-[#ECEEF1]">← Back to log in</button>
    </Shell>
  );
}

/** Settings → Account: password, 2FA, sign out everywhere. */
export function AccountSecurity() {
  const [factors, setFactors] = useState(null);
  const [enroll, setEnroll] = useState(null); // { id, qr, secret }
  const [code, setCode] = useState("");
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(null);

  const load = () => supabase.auth.mfa.listFactors().then(({ data }) => setFactors(data?.totp ?? []));
  useEffect(() => { load(); }, []);
  const active = factors?.find((f) => f.status === "verified");

  const startEnroll = async () => {
    setBusy("enroll");
    // clean up abandoned attempts first
    for (const f of factors ?? []) if (f.status !== "verified") await supabase.auth.mfa.unenroll({ factorId: f.id });
    const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: `Streetify ${new Date().toISOString().slice(0, 10)}` });
    setBusy(null);
    if (error) return toast.error(error.message);
    setEnroll({ id: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
  };
  const confirmEnroll = async () => {
    setBusy("verify");
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: enroll.id, code });
    setBusy(null);
    if (error) return toast.error("Code didn't match. Check your phone's time and try again.");
    toast.success("Two-factor login is on.");
    setEnroll(null); setCode(""); load();
  };
  const disable = async () => {
    if (!confirm("Turn off two-factor login? Your account will only be protected by your password.")) return;
    const { error } = await supabase.auth.mfa.unenroll({ factorId: active.id });
    if (error) return toast.error(error.message);
    toast.success("Two-factor login turned off."); load();
  };
  const changePw = async () => {
    if (pw.length < 10) return toast.error("Use at least 10 characters.");
    setBusy("pw");
    const { error } = await supabase.auth.updateUser({ password: pw });
    setBusy(null);
    if (error) return toast.error(error.message);
    setPw(""); toast.success("Password changed.");
  };
  const signOutAll = async () => {
    if (!confirm("Log out on every device, including this one?")) return;
    await supabase.auth.signOut({ scope: "global" });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 items-end">
        <Field label="Change password" className="flex-1 min-w-[200px]"><Input type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="New password (10+ characters)" /></Field>
        <Button onClick={changePw} loading={busy === "pw"} disabled={!pw}>Update</Button>
      </div>

      <div className="rounded-lg border border-[#24272D] p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm text-[#ECEEF1] flex items-center gap-2"><ShieldCheck className="w-4 h-4" /> Two-factor login</p>
            <p className="text-xs text-[#9AA0AA] mt-0.5">A 6-digit code from Google Authenticator, Authy or 1Password, on top of your password.</p>
          </div>
          {factors === null ? <Spinner className="w-4 h-4" /> : active ? <Button size="sm" variant="danger" onClick={disable}>Turn off</Button> : !enroll && <Button size="sm" variant="primary" loading={busy === "enroll"} onClick={startEnroll}>Turn on</Button>}
        </div>
        {active && <p className="text-xs text-emerald-300 mt-2">On. You'll be asked for a code each time you log in.</p>}
        {enroll && (
          <div className="mt-4 grid sm:grid-cols-[160px_1fr] gap-4 items-start">
            <img src={enroll.qr} alt="Scan with your authenticator app" className="w-40 h-40 bg-white rounded-md p-2" />
            <div className="space-y-3">
              <p className="text-xs text-[#9AA0AA]">1. Scan the QR code with your authenticator app (or enter this key: <span className="font-mono text-[#ECEEF1] select-all break-all">{enroll.secret}</span>).</p>
              <p className="text-xs text-[#9AA0AA]">2. Type the 6-digit code it shows:</p>
              <div className="flex gap-2">
                <Input inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} className="font-mono tracking-[0.3em] max-w-[140px]" />
                <Button variant="primary" loading={busy === "verify"} disabled={code.length !== 6} onClick={confirmEnroll}>Confirm</Button>
                <Button variant="ghost" onClick={() => setEnroll(null)}>Cancel</Button>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between rounded-lg border border-[#24272D] p-4">
        <div><p className="text-sm text-[#ECEEF1]">Log out everywhere</p><p className="text-xs text-[#9AA0AA]">Use this if you lost a phone or shared a computer.</p></div>
        <Button size="sm" onClick={signOutAll}>Log out all devices</Button>
      </div>
    </div>
  );
}
