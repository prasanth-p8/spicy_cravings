import { useState } from "react";
import { Link } from "react-router-dom";
import {
  FiUser,
  FiAtSign,
  FiMail,
  FiLock,
  FiEye,
  FiEyeOff,
  FiAlertCircle,
  FiArrowRight,
} from "react-icons/fi";
import { API_URL } from "../../config";
import { readServerError } from "../../serverError";
import { SLOW_SERVER_NOTE, useSlowNotice } from "../../slowServer";
import { useUsernameCheck } from "../../username";
import AuthLayout from "../AuthLayout";
import GoogleSignIn from "../GoogleSignIn";
import UsernameHelp from "../UsernameHelp";
import { genderOptions } from "../../gender";

//the message shown under each field, or "" when it is fine
const validate = ({
  firstname,
  lastname,
  email,
  password,
  rePassword,
  gender,
}) => ({
  firstname: firstname.trim() === "" ? "Enter your first name" : "",
  lastname: lastname.trim() === "" ? "Enter your last name" : "",
  email:
    email.trim() === ""
      ? "Enter your email"
      : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
      ? ""
      : "Enter a valid email address",
  password:
    password === ""
      ? "Create a password"
      : password.length < 8
      ? "Use at least 8 characters"
      : "",
  rePassword:
    rePassword === ""
      ? "Re-enter your password"
      : rePassword !== password
      ? "Passwords don't match"
      : "",
  gender: gender === "" ? "Please select your gender" : "",
});

function Register(props) {
  const [values, setValues] = useState({
    firstname: "",
    lastname: "",
    username: "",
    email: "",
    password: "",
    rePassword: "",
    //no default: the user has to pick one of the gender options
    gender: "",
  });
  //fields the user has left (or tried to submit), so errors show only then
  const [touched, setTouched] = useState({});
  const [errMsg, setErrMsg] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const slowServer = useSlowNotice(submitting);

  //the username rules, and whether the name is free
  const {
    problem: usernameProblem,
    check: usernameCheck,
    recheck: recheckUsername,
  } = useUsernameCheck(values);

  const errors = { ...validate(values), username: usernameProblem };
  const errorFor = (name) => {
    //a wrong character or a taken name shows straight away
    const showNow = name === "username" && values.username.trim().length >= 3;
    return touched[name] || showNow ? errors[name] : "";
  };

  const setValue = (name) => (event) =>
    setValues((prev) => ({ ...prev, [name]: event.target.value }));
  const touch = (name) => () =>
    setTouched((prev) => ({ ...prev, [name]: true }));

  //funciton trigger when user clicks the submit button
  const registerUser = async (event) => {
    event.preventDefault();
    setTouched({
      firstname: true,
      lastname: true,
      username: true,
      email: true,
      password: true,
      rePassword: true,
      gender: true,
    });
    if (Object.values(errors).some((message) => message !== "")) return;

    const { firstname, lastname, username, email, password, gender } = values;
    const userDetails = {
      firstname: firstname.trim(),
      lastname: lastname.trim(),
      username: username.trim(),
      email: email.trim(),
      password,
      gender,
    };
    const url = `${API_URL}/register`;
    const options = {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(userDetails),
    };

    setSubmitting(true);
    setErrMsg("");
    try {
      const response = await fetch(url, options);
      if (response.ok) {
        const { history } = props;
        history.replace("/login");
        return;
      }
      if (response.status === 409) {
        //taken since it was checked: show the free ones under the field
        await recheckUsername();
      }
      setErrMsg(await readServerError(response));
    } catch (error) {
      setErrMsg("Could not reach the server. Please try again.");
    }
    setSubmitting(false);
  };

  //one labelled input with an icon and its error message
  const renderField = ({
    name,
    label,
    icon: Icon,
    type = "text",
    placeholder,
    autoComplete,
    hint,
    help = null,
    passwordToggle = false,
  }) => {
    const error = errorFor(name);
    const id = `register-${name}`;
    return (
      <div className={`auth-field ${error ? "has-error" : ""}`}>
        <label className="auth-label" htmlFor={id}>
          {label}
        </label>
        <div className="auth-input-wrap">
          <Icon aria-hidden="true" />
          <input
            id={id}
            className="auth-input"
            type={passwordToggle ? (showPassword ? "text" : "password") : type}
            placeholder={placeholder}
            autoComplete={autoComplete}
            value={values[name]}
            onChange={setValue(name)}
            onBlur={touch(name)}
            aria-invalid={Boolean(error)}
          />
          {passwordToggle && (
            <button
              type="button"
              className="auth-eye-button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <FiEyeOff /> : <FiEye />}
            </button>
          )}
        </div>
        {error ? (
          <p className="auth-field-error">{error}</p>
        ) : (
          hint && <p className="auth-hint">{hint}</p>
        )}
        {help}
      </div>
    );
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Register with Spicy Cravings to get personalized offers."
    >
      <form className="auth-form" onSubmit={registerUser} noValidate>
        <div className="auth-row">
          {renderField({
            name: "firstname",
            label: "First name",
            icon: FiUser,
            placeholder: "First name",
            autoComplete: "given-name",
          })}
          {renderField({
            name: "lastname",
            label: "Last name",
            icon: FiUser,
            placeholder: "Last name",
            autoComplete: "family-name",
          })}
        </div>
        <div className="auth-row">
          {renderField({
            name: "username",
            label: "Username",
            icon: FiAtSign,
            placeholder: "Pick a username",
            autoComplete: "username",
            hint: usernameCheck ? "" : "Letters and numbers only",
            help: (
              <UsernameHelp
                check={usernameCheck}
                onPick={(name) =>
                  setValues((prev) => ({ ...prev, username: name }))
                }
              />
            ),
          })}
          {renderField({
            name: "email",
            label: "Email",
            icon: FiMail,
            type: "email",
            placeholder: "you@example.com",
            autoComplete: "email",
          })}
        </div>
        <div className="auth-row">
          {renderField({
            name: "password",
            label: "Password",
            icon: FiLock,
            placeholder: "Create a password",
            autoComplete: "new-password",
            hint: "At least 8 characters",
            passwordToggle: true,
          })}
          {renderField({
            name: "rePassword",
            label: "Confirm password",
            icon: FiLock,
            type: "password",
            placeholder: "Re-enter password",
            autoComplete: "new-password",
          })}
        </div>
        <fieldset className="auth-choice-group">
          <legend>Gender</legend>
          <div className="auth-choices">
            {genderOptions.map(({ value, label }) => (
              <div key={value} className="auth-choice">
                <input
                  type="radio"
                  name="gender"
                  id={`gender-${value}`}
                  value={value}
                  checked={values.gender === value}
                  onChange={(e) => {
                    setValue("gender")(e);
                    touch("gender")();
                  }}
                />
                <label htmlFor={`gender-${value}`}>{label}</label>
              </div>
            ))}
          </div>
          {errorFor("gender") && (
            <p className="auth-field-error">{errorFor("gender")}</p>
          )}
        </fieldset>
        {errMsg !== "" && (
          <p className="auth-alert" role="alert">
            <FiAlertCircle aria-hidden="true" /> {errMsg}
          </p>
        )}
        <button className="auth-submit" type="submit" disabled={submitting}>
          {submitting ? (
            "Creating account..."
          ) : (
            <>
              Create account <FiArrowRight aria-hidden="true" />
            </>
          )}
        </button>
        {slowServer && (
          <p className="auth-slow-note" role="status">
            {SLOW_SERVER_NOTE}
          </p>
        )}
      </form>
      <GoogleSignIn text="signup_with" />
      <p className="auth-switch">
        Already have an account?
        <Link to="/login">Login</Link>
      </p>
    </AuthLayout>
  );
}

export default Register;
