import { useState } from "react";
import { Link, Redirect } from "react-router-dom";
import Cookies from "js-cookie";
import {
  FiUser,
  FiLock,
  FiHash,
  FiEye,
  FiEyeOff,
  FiAlertCircle,
  FiArrowRight,
  FiArrowLeft,
  FiCheckCircle,
} from "react-icons/fi";

import { API_URL } from "../../config";
import { readServerError } from "../../serverError";
import { SLOW_SERVER_NOTE, useSlowNotice } from "../../slowServer";
import AuthLayout from "../AuthLayout";

const post = (path, body) =>
  fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

//"forgot password": ask for a code by email, then set a new password with it
function ForgotPassword() {
  //"request" (ask for the code), "reset" (enter it) or "done"
  const [step, setStep] = useState("request");
  const [account, setAccount] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [note, setNote] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const slowServer = useSlowNotice(submitting);

  if (Cookies.get("jwt_token") !== undefined) {
    return <Redirect to="/" />;
  }

  const send = async (path, body, onSuccess) => {
    setSubmitting(true);
    setErrorMsg("");
    try {
      const response = await post(path, body);
      if (response.ok) {
        onSuccess(await response.json());
      } else {
        setErrorMsg(await readServerError(response));
      }
    } catch (error) {
      setErrorMsg("Could not reach the server. Please try again.");
    }
    setSubmitting(false);
  };

  const requestCode = (event) => {
    event.preventDefault();
    if (account.trim() === "") {
      setFieldError("account");
      return;
    }
    setFieldError("");
    send("/password-reset/request", { account: account.trim() }, (data) => {
      setNote(data.message);
      setCode("");
      setStep("reset");
    });
  };

  const resetPassword = (event) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(code.trim())) {
      setFieldError("code");
      return;
    }
    if (password.length < 8) {
      setFieldError("password");
      return;
    }
    setFieldError("");
    send(
      "/password-reset/confirm",
      { account: account.trim(), code: code.trim(), password },
      (data) => {
        setNote(data.message);
        setStep("done");
      }
    );
  };

  const renderError = () =>
    errorMsg !== "" && (
      <p className="auth-alert" role="alert">
        <FiAlertCircle aria-hidden="true" /> {errorMsg}
      </p>
    );

  const renderSlowNote = () =>
    slowServer && (
      <p className="auth-slow-note" role="status">
        {SLOW_SERVER_NOTE}
      </p>
    );

  if (step === "done") {
    return (
      <AuthLayout title="All set 🎉" subtitle={note}>
        <p className="auth-alert auth-alert-success" role="status">
          <FiCheckCircle aria-hidden="true" /> Use your new password next time
          you log in.
        </p>
        <Link to="/login" className="auth-submit auth-link-button">
          Go to login <FiArrowRight aria-hidden="true" />
        </Link>
      </AuthLayout>
    );
  }

  if (step === "reset") {
    return (
      <AuthLayout
        title="Check your email 📬"
        subtitle="Enter the 6-digit code we sent and choose a new password."
      >
        <form onSubmit={resetPassword} className="auth-form" noValidate>
          <p className="auth-alert auth-alert-info" role="status">
            <FiAlertCircle aria-hidden="true" /> {note} The code works for 15
            minutes.
          </p>
          <div className={`auth-field ${fieldError === "code" ? "has-error" : ""}`}>
            <label className="auth-label" htmlFor="reset-code">
              6-digit code
            </label>
            <div className="auth-input-wrap">
              <FiHash aria-hidden="true" />
              <input
                id="reset-code"
                className="auth-input"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={code}
                placeholder="eg: 482913"
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                aria-invalid={fieldError === "code"}
              />
            </div>
            {fieldError === "code" && (
              <p className="auth-field-error">Enter the 6 digits from the email</p>
            )}
          </div>
          <div
            className={`auth-field ${fieldError === "password" ? "has-error" : ""}`}
          >
            <label className="auth-label" htmlFor="reset-password">
              New password
            </label>
            <div className="auth-input-wrap">
              <FiLock aria-hidden="true" />
              <input
                id="reset-password"
                className="auth-input"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={password}
                placeholder="At least 8 characters"
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={fieldError === "password"}
              />
              <button
                type="button"
                className="auth-eye-button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <FiEyeOff /> : <FiEye />}
              </button>
            </div>
            {fieldError === "password" && (
              <p className="auth-field-error">Use at least 8 characters</p>
            )}
          </div>
          {renderError()}
          <button className="auth-submit" type="submit" disabled={submitting}>
            {submitting ? (
              "Saving..."
            ) : (
              <>
                Set new password <FiArrowRight aria-hidden="true" />
              </>
            )}
          </button>
          {renderSlowNote()}
        </form>
        <p className="auth-switch">
          No email?
          <button
            type="button"
            className="auth-text-button"
            onClick={() => {
              setErrorMsg("");
              setFieldError("");
              setStep("request");
            }}
          >
            Send a new code
          </button>
        </p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Forgot password? 🔑"
      subtitle="Enter your username or email and we'll email you a code to reset it."
    >
      <form onSubmit={requestCode} className="auth-form" noValidate>
        <div className={`auth-field ${fieldError === "account" ? "has-error" : ""}`}>
          <label className="auth-label" htmlFor="reset-account">
            Username or email
          </label>
          <div className="auth-input-wrap">
            <FiUser aria-hidden="true" />
            <input
              id="reset-account"
              className="auth-input"
              type="text"
              autoComplete="username"
              value={account}
              placeholder="Enter your username or email"
              onChange={(e) => setAccount(e.target.value)}
              aria-invalid={fieldError === "account"}
            />
          </div>
          {fieldError === "account" && (
            <p className="auth-field-error">Enter your username or email</p>
          )}
        </div>
        {renderError()}
        <button className="auth-submit" type="submit" disabled={submitting}>
          {submitting ? (
            "Sending code..."
          ) : (
            <>
              Email me a code <FiArrowRight aria-hidden="true" />
            </>
          )}
        </button>
        {renderSlowNote()}
      </form>
      <p className="auth-switch">
        <FiArrowLeft aria-hidden="true" /> Remembered it?
        <Link to="/login">Back to login</Link>
      </p>
    </AuthLayout>
  );
}

export default ForgotPassword;
