import { useState } from "react";
import { Link, Redirect } from "react-router-dom";
import Cookies from "js-cookie";
import {
  FiUser,
  FiLock,
  FiEye,
  FiEyeOff,
  FiAlertCircle,
  FiArrowRight,
} from "react-icons/fi";

import { API_URL } from "../../config";
import { readServerError } from "../../serverError";
import { SLOW_SERVER_NOTE, useSlowNotice } from "../../slowServer";
import AuthLayout from "../AuthLayout";
import GoogleSignIn from "../GoogleSignIn";

function Login(props) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [errMsgUsername, setErrMsgUsername] = useState(false);
  const [errMsgPassword, setErrMsgPassword] = useState(false);
  const [loginErrorMsg, setLoginErrorMsg] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const slowServer = useSlowNotice(submitting);

  //showing error message if user lose focus on username input element
  const showErrorUsername = () => {
    setErrMsgUsername(username.trim() === "");
  };

  //showing error message if user lose focus on password input element
  const showErrorPassword = () => {
    setErrMsgPassword(password === "");
  };

  //function executes when user submits proper username & password
  const onSubmit = (token) => {
    setLoginErrorMsg("");
    const { history } = props;
    Cookies.set("jwt_token", token, { expires: 30 });
    history.replace("/");
  };

  //funciton trigger when user clicks the submit button
  const loginUser = async (event) => {
    event.preventDefault();
    //an empty field gets its message straight away
    setErrMsgUsername(username.trim() === "");
    setErrMsgPassword(password === "");
    if (username.trim() === "" || password === "") return;

    const url = `${API_URL}/login`;
    const options = {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ username, password }),
    };

    setSubmitting(true);
    setLoginErrorMsg("");
    try {
      const response = await fetch(url, options);
      if (response.ok) {
        const responseData = await response.json();
        onSubmit(responseData.jwtToken);
        return;
      }
      setLoginErrorMsg(await readServerError(response));
    } catch (error) {
      setLoginErrorMsg("Could not reach the server. Please try again.");
    }
    setSubmitting(false);
  };

  //getting jwt token from Cookies
  const jwtToken = Cookies.get("jwt_token");

  //if jwtToken is not undefined the user is redirect to home page
  if (jwtToken !== undefined) {
    return <Redirect to="/" />;
  }

  return (
    <AuthLayout
      title="Welcome back 👋"
      subtitle="Log in to order your favourite dishes."
    >
      <form onSubmit={loginUser} className="auth-form" noValidate>
        <div className={`auth-field ${errMsgUsername ? "has-error" : ""}`}>
          <label className="auth-label" htmlFor="login-username">
            Username
          </label>
          <div className="auth-input-wrap">
            <FiUser aria-hidden="true" />
            <input
              id="login-username"
              className="auth-input"
              type="text"
              autoComplete="username"
              value={username}
              placeholder="Enter your username"
              onChange={(e) => setUsername(e.target.value)}
              onBlur={showErrorUsername}
              aria-invalid={errMsgUsername}
            />
          </div>
          {errMsgUsername && (
            <p className="auth-field-error">Enter your username</p>
          )}
        </div>
        <div className={`auth-field ${errMsgPassword ? "has-error" : ""}`}>
          <label className="auth-label" htmlFor="login-password">
            Password
          </label>
          <div className="auth-input-wrap">
            <FiLock aria-hidden="true" />
            <input
              id="login-password"
              className="auth-input"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
              onChange={(e) => setPassword(e.target.value)}
              onBlur={showErrorPassword}
              value={password}
              aria-invalid={errMsgPassword}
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
          {errMsgPassword && (
            <p className="auth-field-error">Enter your password</p>
          )}
          <Link to="/forgot-password" className="auth-forgot-link">
            Forgot password?
          </Link>
        </div>
        {loginErrorMsg === "" &&
          props.location &&
          props.location.state &&
          props.location.state.sessionEnded && (
            <p className="auth-alert auth-alert-info" role="status">
              <FiAlertCircle aria-hidden="true" /> Your session has ended.
              Please log in again.
            </p>
          )}
        {loginErrorMsg !== "" && (
          <p className="auth-alert" role="alert">
            <FiAlertCircle aria-hidden="true" /> {loginErrorMsg}
          </p>
        )}
        <button className="auth-submit" type="submit" disabled={submitting}>
          {submitting ? (
            "Logging in..."
          ) : (
            <>
              Login <FiArrowRight aria-hidden="true" />
            </>
          )}
        </button>
        {slowServer && (
          <p className="auth-slow-note" role="status">
            {SLOW_SERVER_NOTE}
          </p>
        )}
      </form>
      <GoogleSignIn text="signin_with" />
      <p className="auth-switch">
        Don't have an account?
        <Link to="/register">Register</Link>
      </p>
    </AuthLayout>
  );
}

export default Login;
