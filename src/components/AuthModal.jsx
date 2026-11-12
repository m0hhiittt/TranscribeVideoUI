import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  AudioLines,
  LoaderCircle,
  LogIn,
  UserRound,
  X,
} from "lucide-react";
import { auth } from "../api";

const GOOGLE_SCRIPT_ID = "google-identity-services";
const GOOGLE_SCRIPT_URL = "https://accounts.google.com/gsi/client";

let googleScriptPromise;
let googleInitializedClientId = "";
let googleCredentialHandler = null;

function loadGoogleIdentityServices() {
  if (window.google?.accounts?.id) {
    return Promise.resolve(window.google.accounts.id);
  }

  if (googleScriptPromise) return googleScriptPromise;

  googleScriptPromise = new Promise((resolve, reject) => {
    let script = document.getElementById(GOOGLE_SCRIPT_ID);

    const handleLoad = () => {
      if (window.google?.accounts?.id) {
        resolve(window.google.accounts.id);
      } else {
        googleScriptPromise = null;
        reject(new Error("Google sign-in could not be loaded. Please refresh and try again."));
      }
    };

    const handleError = () => {
      googleScriptPromise = null;
      reject(new Error("Could not load Google sign-in. Check your internet connection."));
    };

    if (!script) {
      script = document.createElement("script");
      script.id = GOOGLE_SCRIPT_ID;
      script.src = GOOGLE_SCRIPT_URL;
      script.async = true;
      script.defer = true;
      script.addEventListener("load", handleLoad, { once: true });
      script.addEventListener("error", handleError, { once: true });
      document.head.appendChild(script);
      return;
    }

    script.addEventListener("load", handleLoad, { once: true });
    script.addEventListener("error", handleError, { once: true });
  });

  return googleScriptPromise;
}

export function AuthModal({ onClose, onSuccess }) {
  const [tab, setTab] = useState("login");
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    roleId: 0,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [googleReady, setGoogleReady] = useState(false);
  const [googleLoadError, setGoogleLoadError] = useState("");
  const googleButtonRef = useRef(null);
  const onSuccessRef = useRef(onSuccess);
  const configuredClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim() || "";
  const clientId = configuredClientId.startsWith("YOUR_") ? "" : configuredClientId;

  // Keep the latest callback without reinitializing Google's sign-in client.
  onSuccessRef.current = onSuccess;

  useEffect(() => {
    let isMounted = true;

    if (!clientId) return undefined;

    loadGoogleIdentityServices()
      .then((googleIdentity) => {
        if (!isMounted || !googleButtonRef.current) return;

        googleCredentialHandler = async (response) => {
          if (!response?.credential) {
            setError("Google did not return an ID token. Please try again.");
            return;
          }

          setBusy(true);
          setError("");

          try {
            const result = await auth.googleLogin({ idToken: response.credential });
            onSuccessRef.current(result);
          } catch (requestError) {
            setError(requestError.message || "Google sign-in failed. Please try again.");
          } finally {
            setBusy(false);
          }
        };

        if (googleInitializedClientId !== clientId) {
          googleIdentity.initialize({
            client_id: clientId,
            auto_select: false,
            callback: (response) => googleCredentialHandler?.(response),
          });
          googleInitializedClientId = clientId;
        }

        googleButtonRef.current.innerHTML = "";
        googleIdentity.renderButton(googleButtonRef.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          text: "continue_with",
          shape: "rectangular",
          logo_alignment: "left",
          width: Math.min(Math.max(googleButtonRef.current.clientWidth, 220), 380),
        });

        setGoogleReady(true);
      })
      .catch((loadError) => {
        if (isMounted) setGoogleLoadError(loadError.message);
      });

    return () => {
      isMounted = false;
      if (googleButtonRef.current) googleButtonRef.current.innerHTML = "";
      googleCredentialHandler = null;
    };
  }, [clientId]);

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function changeTab(nextTab) {
    setTab(nextTab);
    setError("");
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");

    try {
      const result = tab === "login"
        ? await auth.login({ email: form.email.trim(), password: form.password })
        : await auth.register({ ...form, email: form.email.trim() });

      onSuccess(result);
    } catch (requestError) {
      setError(requestError.message || "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function handleBackdropClick(event) {
    if (event.target === event.currentTarget && !busy) onClose();
  }

  return (
    <motion.div
      className="modal-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={handleBackdropClick}
    >
      <motion.section
        className="auth-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-title"
        initial={{ opacity: 0, scale: 0.97, y: 18 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.98, y: 10 }}
        transition={{ duration: 0.22, ease: "easeOut" }}
      >
        <button
          className="modal-close"
          type="button"
          onClick={onClose}
          aria-label="Close sign-in dialog"
          disabled={busy}
        >
          <X size={18} />
        </button>

        <div className="auth-logo">
          <div className="brand-mark"><AudioLines size={19} /></div>
          <span>verba<span className="brand-dot">.</span></span>
        </div>

        <div className="auth-intro">
          <span className="auth-eyebrow">YOUR WORKSPACE, READY</span>
          <h2 id="auth-title">{tab === "login" ? "Welcome back." : "Create your account."}</h2>
          <p>
            {tab === "login"
              ? "Sign in to continue with your video and audio projects."
              : "Create an account to save and manage your transcriptions."}
          </p>
        </div>

        <div className="auth-tabs" role="tablist" aria-label="Authentication options">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "login"}
            className={tab === "login" ? "active" : ""}
            onClick={() => changeTab("login")}
            disabled={busy}
          >
            Sign in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "register"}
            className={tab === "register" ? "active" : ""}
            onClick={() => changeTab("register")}
            disabled={busy}
          >
            Create account
          </button>
        </div>

        <div className="google-auth-section">
          {clientId ? (
            <>
              <div
                ref={googleButtonRef}
                id="google-signin-button"
                className={`google-button-slot ${googleReady ? "ready" : ""}`}
              />
              {!googleReady && !googleLoadError && (
                <span className="google-loading"><LoaderCircle size={14} className="spin" /> Loading Google sign-in…</span>
              )}
              {googleLoadError && <div className="auth-error">{googleLoadError}</div>}
            </>
          ) : (
            <div className="google-config-note">
              Google sign-in is not configured yet. Add <code>VITE_GOOGLE_CLIENT_ID</code> to your <code>.env.local</code> file.
            </div>
          )}
        </div>

        <div className="auth-divider"><span>or continue with email</span></div>

        <form onSubmit={submit}>
          {tab === "register" && (
            <label className="auth-field">
              <span>Full name</span>
              <input
                name="fullName"
                type="text"
                placeholder="Enter your name"
                value={form.fullName}
                onChange={updateField}
                autoComplete="name"
                required
                disabled={busy}
              />
            </label>
          )}

          <label className="auth-field">
            <span>Email address</span>
            <input
              name="email"
              type="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={updateField}
              autoComplete="email"
              required
              disabled={busy}
            />
          </label>

          <label className="auth-field">
            <span>Password</span>
            <input
              name="password"
              type="password"
              placeholder="Enter your password"
              value={form.password}
              onChange={updateField}
              autoComplete={tab === "login" ? "current-password" : "new-password"}
              required
              disabled={busy}
            />
          </label>

          {error && <div className="auth-error" role="alert">{error}</div>}

          <button className="primary-cta auth-submit" type="submit" disabled={busy}>
            {busy ? (
              <><LoaderCircle className="spin" size={16} /> Please wait…</>
            ) : tab === "login" ? (
              <><LogIn size={16} /> Sign in & continue</>
            ) : (
              <><UserRound size={16} /> Create account</>
            )}
          </button>
        </form>

        <span className="auth-footnote">
          By continuing, you agree to use Verba responsibly. Your files are processed by the connected API.
        </span>
      </motion.section>
    </motion.div>
  );
}
