"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import {
  RecaptchaVerifier,
  signInWithPhoneNumber,
  type ConfirmationResult,
} from "firebase/auth";
import { getFirebaseAuth, isFirebaseConfigured, toE164Phone } from "@/lib/firebase";
import { checkPhoneRegistered, loginWithFirebase } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import type { StoreCustomer } from "@/types/product";

const field =
  "w-full rounded-lg border border-forest/20 bg-[#fffdf8] px-4 py-3.5 text-[15px] text-ink outline-none transition placeholder:text-ink-soft/70 focus:border-forest/45 focus:bg-white";
const label = "text-[12px] font-medium tracking-wide text-ink-soft";
const primaryBtn =
  "flex w-full items-center justify-center rounded-lg bg-forest px-4 py-3.5 text-[13px] font-semibold tracking-[0.14em] text-white uppercase transition hover:bg-forest-deep disabled:opacity-60";

type Props = {
  /** "register": fields -> Send OTP -> verify -> account created. "login": existing users only. */
  mode: "login" | "register";
  nextPath?: string;
  onSuccess?: (customer: StoreCustomer) => void;
  onSwitchMode?: (mode: "login" | "register") => void;
};

function friendlyError(err: unknown) {
  const raw = err instanceof Error ? err.message : String(err || "Something went wrong");
  const codeMatch = raw.match(/\((auth\/[a-z0-9-]+)\)/i);
  const code = codeMatch?.[1]?.toLowerCase() || "";

  if (code === "auth/invalid-verification-code" || code === "auth/code-expired") {
    return "Wrong or expired OTP. Please check the code or request a new OTP.";
  }
  if (code === "auth/invalid-app-credential" || /invalid-app-credential|INVALID_APP_CREDENTIAL/i.test(raw)) {
    return (
      "Web phone OTP fails on localhost (Firebase blocks real SMS from localhost). " +
      "Test on the live domain, or use a Firebase test phone number."
    );
  }
  if (code === "auth/operation-not-allowed") {
    return "Phone sign-in is disabled or SMS region is blocked. Enable Phone auth and allow region IN (India).";
  }
  if (code === "auth/billing-not-enabled") {
    return "Firebase project must be on the Blaze (pay-as-you-go) plan to send SMS OTPs.";
  }
  if (code === "auth/too-many-requests") {
    return "Too many OTP attempts. Please wait a few minutes and try again.";
  }
  if (code === "auth/invalid-phone-number") {
    return "Invalid phone number. Use a valid 10-digit Indian mobile number.";
  }
  if (code === "auth/captcha-check-failed") {
    return (
      "reCAPTCHA failed for this domain. Add abhimantritstore.com to Firebase Authorized domains " +
      "and allow it on the Browser API key referrers."
    );
  }
  if (/recaptcha[_\s-]?timeout|timeout \(23\)/i.test(raw)) {
    return (
      "reCAPTCHA timed out. Refresh the page, complete the checkbox, then try again. " +
      "On localhost, use a Firebase test phone number with NEXT_PUBLIC_FIREBASE_PHONE_TEST_MODE=true."
    );
  }
  return raw.replace(/^Firebase:\s*/i, "");
}

const phoneTestMode = process.env.NEXT_PUBLIC_FIREBASE_PHONE_TEST_MODE === "true";

export function PhoneOtpAuth({ mode, nextPath, onSuccess, onSwitchMode }: Props) {
  const isRegister = mode === "register";
  const setSession = useAuthStore((s) => s.setSession);
  const [step, setStep] = useState<"details" | "otp">("details");
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [switchHint, setSwitchHint] = useState<"login" | "register" | null>(null);
  const confirmationRef = useRef<ConfirmationResult | null>(null);
  const verifierRef = useRef<RecaptchaVerifier | null>(null);
  const captchaHostRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<number | null>(null);

  function clearVerifier() {
    try {
      if (verifierRef.current && widgetIdRef.current != null) {
        verifierRef.current.clear();
      }
    } catch {
      /* ignore */
    }
    verifierRef.current = null;
    widgetIdRef.current = null;
    if (captchaHostRef.current) {
      captchaHostRef.current.innerHTML = "";
    }
  }

  useEffect(() => {
    return () => clearVerifier();
  }, []);

  async function createVerifier() {
    if (!isFirebaseConfigured()) {
      throw new Error("Firebase OTP is not configured");
    }
    clearVerifier();
    const host = captchaHostRef.current;
    if (!host) {
      throw new Error("reCAPTCHA container missing");
    }

    const mount = document.createElement("div");
    mount.id = `recaptcha-${Date.now()}`;
    host.appendChild(mount);

    const auth = getFirebaseAuth();

    if (phoneTestMode) {
      // Firebase test phone numbers — skip live reCAPTCHA (avoids Timeout on localhost).
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (auth.settings as any).appVerificationDisabledForTesting = true;
    }

    const verifier = new RecaptchaVerifier(auth, mount, {
      size: phoneTestMode ? "invisible" : "normal",
      callback: () => {
        /* solved */
      },
      "expired-callback": () => {
        setError("reCAPTCHA expired. Solve it again, then tap the button.");
      },
    });
    widgetIdRef.current = await verifier.render();
    verifierRef.current = verifier;
    return verifier;
  }

  useEffect(() => {
    if (step !== "details" || !isFirebaseConfigured()) return;
    let cancelled = false;
    (async () => {
      try {
        if (!verifierRef.current) await createVerifier();
      } catch (err) {
        if (!cancelled) setError(friendlyError(err));
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  async function sendOtp(e: FormEvent) {
    e.preventDefault();
    setError("");
    setInfo("");
    setSwitchHint(null);

    const e164 = toE164Phone(phone);
    if (!e164 || phone.length !== 10) {
      setError("Enter a valid 10-digit mobile number");
      return;
    }
    if (isRegister) {
      if (!name.trim()) {
        setError("Enter your full name");
        return;
      }
      if (password.length < 6) {
        setError("Password must be at least 6 characters");
        return;
      }
      if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        setError("Enter a valid email or leave it blank");
        return;
      }
    }

    setLoading(true);
    try {
      // Registered-number check BEFORE spending an SMS
      const registered = await checkPhoneRegistered(e164);
      if (isRegister && registered) {
        setError("An account with this mobile number already exists. Please sign in instead.");
        setSwitchHint("login");
        return;
      }
      if (!isRegister && !registered) {
        setError("No account found for this mobile number. Please sign up first.");
        setSwitchHint("register");
        return;
      }

      const auth = getFirebaseAuth();
      const verifier = verifierRef.current || (await createVerifier());
      const confirmation = await signInWithPhoneNumber(auth, e164, verifier);
      confirmationRef.current = confirmation;
      setStep("otp");
      setInfo(`OTP sent to ${e164}`);
      clearVerifier();
    } catch (err) {
      clearVerifier();
      setError(friendlyError(err));
      try {
        await createVerifier();
      } catch {
        /* ignore */
      }
    } finally {
      setLoading(false);
    }
  }

  async function verifyOtp(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!confirmationRef.current) {
      setError("Please request OTP again");
      setStep("details");
      return;
    }
    const code = otp.replace(/\D/g, "");
    if (code.length < 6) {
      setError("Enter the 6-digit OTP");
      return;
    }
    setLoading(true);
    try {
      const cred = await confirmationRef.current.confirm(code);
      const idToken = await cred.user.getIdToken();
      const res = await loginWithFirebase(
        isRegister
          ? {
              idToken,
              mode: "register",
              name: name.trim(),
              email: email.trim() || undefined,
              password,
            }
          : { idToken, mode: "login" },
      );
      clearVerifier();
      setSession(res.data.token, res.data.customer);
      onSuccess?.(res.data.customer);
      if (nextPath) {
        window.location.replace(nextPath);
      }
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setLoading(false);
    }
  }

  if (!isFirebaseConfigured()) {
    return (
      <p className="rounded-lg border border-sale/30 bg-sale/5 px-4 py-3 text-sm text-sale">
        Mobile OTP is not configured. Add Firebase keys to the storefront env.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {step === "details" ? (
        <form onSubmit={sendOtp} className="space-y-4">
          {isRegister ? (
            <label className="block space-y-1.5">
              <span className={label}>Full name</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                required
                className={field}
                autoComplete="name"
              />
            </label>
          ) : null}

          <label className="block space-y-1.5">
            <span className={label}>Mobile number</span>
            <div className="flex overflow-hidden rounded-lg border border-forest/20 bg-[#fffdf8] transition focus-within:border-forest/45 focus-within:bg-white">
              <span className="inline-flex items-center border-r border-forest/15 bg-forest/[0.04] px-3.5 text-[15px] font-medium text-forest">
                +91
              </span>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                onPaste={(e) => {
                  e.preventDefault();
                  setPhone(e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 10));
                }}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={10}
                required
                placeholder="10-digit number"
                className="w-full bg-transparent px-4 py-3.5 text-[15px] text-ink outline-none placeholder:text-ink-soft/70"
                autoComplete="tel-national"
              />
            </div>
          </label>

          {isRegister ? (
            <>
              <label className="block space-y-1.5">
                <span className={label}>
                  Email <span className="font-normal opacity-70">(optional)</span>
                </span>
                <input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  type="email"
                  placeholder="you@example.com"
                  className={field}
                  autoComplete="email"
                />
              </label>
              <label className="block space-y-1.5">
                <span className={label}>Set password</span>
                <input
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  type="password"
                  required
                  minLength={6}
                  placeholder="Minimum 6 characters"
                  className={field}
                  autoComplete="new-password"
                />
              </label>
            </>
          ) : null}

          <div>
            {!phoneTestMode ? (
              <p className={`mb-2 ${label}`}>Please confirm you’re not a robot</p>
            ) : (
              <p className={`mb-2 ${label}`}>
                Test mode: use your Firebase test number + fixed OTP (no SMS / reCAPTCHA).
              </p>
            )}
            <div ref={captchaHostRef} className={phoneTestMode ? "hidden" : "min-h-[78px]"} />
          </div>

          <button type="submit" disabled={loading} className={primaryBtn}>
            {loading ? "Please wait…" : isRegister ? "Sign up & send OTP" : "Send OTP"}
          </button>
        </form>
      ) : (
        <form onSubmit={verifyOtp} className="space-y-4">
          <p className="text-center text-[14px] leading-relaxed text-ink-soft">
            {info || "Enter the 6-digit code sent to your phone"}
          </p>
          <label className="block space-y-1.5">
            <span className={label}>OTP</span>
            <input
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="••••••"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              required
              className={`${field} text-center text-xl tracking-[0.35em]`}
              autoComplete="one-time-code"
            />
          </label>

          <button type="submit" disabled={loading} className={primaryBtn}>
            {loading ? "Verifying…" : isRegister ? "Verify & create account" : "Verify & sign in"}
          </button>
          <button
            type="button"
            className="w-full py-2 text-center text-[13px] font-medium tracking-wide text-ink-soft underline-offset-4 transition hover:text-forest hover:underline"
            disabled={loading}
            onClick={() => {
              clearVerifier();
              setStep("details");
              setOtp("");
              setError("");
              confirmationRef.current = null;
            }}
          >
            Change number
          </button>
        </form>
      )}

      {error ? <p className="text-sm leading-relaxed text-sale">{error}</p> : null}
      {switchHint && onSwitchMode ? (
        <button
          type="button"
          onClick={() => onSwitchMode(switchHint)}
          className="w-full text-center text-[13px] font-semibold tracking-wide text-forest underline underline-offset-4"
        >
          {switchHint === "login" ? "Go to Sign in" : "Go to Sign up"}
        </button>
      ) : null}
    </div>
  );
}
