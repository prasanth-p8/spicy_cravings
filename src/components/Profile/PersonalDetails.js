import { useState } from "react";
import Cookies from "js-cookie";
import {
  FaPen,
  FaUser,
  FaEnvelope,
  FaVenusMars,
  FaLock,
  FaAt,
  FaCheckCircle,
} from "react-icons/fa";
import { FiAlertCircle, FiEye, FiEyeOff } from "react-icons/fi";
import { API_URL } from "../../config";
import { readServerError } from "../../serverError";
import { useUsernameCheck } from "../../username";
import UsernameHelp from "../UsernameHelp";
import { genderOptions, getGenderLabel } from "../../gender";
import "./PersonalDetails.scss";

// "rajini" -> "Rajini"; safe for empty values (Google may give no last name).
const capitalize = (text) =>
  text ? text[0].toUpperCase() + text.slice(1) : "";

//the same checks the server makes, so mistakes show before saving
//(usernameProblem comes from useUsernameCheck)
const validateDetails = ({ firstname, lastname, gender }, usernameProblem) => {
  const errors = {};
  if (firstname.trim() === "") errors.firstname = "Enter your first name";
  else if (firstname.trim().length > 50) errors.firstname = "Up to 50 characters";
  if (lastname.trim().length > 50) errors.lastname = "Up to 50 characters";
  if (usernameProblem) errors.username = usernameProblem;
  if (!gender) errors.gender = "Choose an option";
  return errors;
};

//sends a change to the server; resolves to the reply, or throws with the
//server's reason. A rejected login ends the session.
const sendUpdate = async (path, body, onSessionEnded) => {
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        authorization: `Bearer ${Cookies.get("jwt_token")}`,
      },
      body: JSON.stringify(body),
    });
  } catch (error) {
    throw new Error("Could not reach the server. Please try again.");
  }
  if (response.status === 401) {
    onSessionEnded();
    throw new Error("");
  }
  if (!response.ok) {
    const error = new Error(await readServerError(response));
    error.status = response.status;
    throw error;
  }
  return response.json();
};

function PersonalDetails({ data, onSaved, onSessionEnded }) {
  const { username, firstname, lastname, email, gender } = data;
  const googleLinked = Boolean(data.google_linked);

  //"view", "edit" (name, username, gender) or "password"
  const [mode, setMode] = useState("view");
  const [form, setForm] = useState(null);
  const [touched, setTouched] = useState({});
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState("");
  //a short note after a successful save, eg: "Details updated"
  const [notice, setNotice] = useState("");
  const [passwords, setPasswords] = useState({
    current: "",
    next: "",
    confirm: "",
  });
  const [showPasswords, setShowPasswords] = useState(false);
  const usernameField = useUsernameCheck({
    username: form ? form.username : username || "",
    firstname: form ? form.firstname : "",
    lastname: form ? form.lastname : "",
    ownUsername: username || "",
  });

  const startEditing = () => {
    setForm({
      firstname: firstname || "",
      lastname: lastname || "",
      username: username || "",
      gender: gender || "",
    });
    setTouched({});
    setServerError("");
    setNotice("");
    setMode("edit");
  };

  const startPasswordChange = () => {
    setPasswords({ current: "", next: "", confirm: "" });
    setTouched({});
    setServerError("");
    setNotice("");
    setShowPasswords(false);
    setMode("password");
  };

  const cancel = () => {
    setServerError("");
    setMode("view");
  };

  const changeField = (field) => (event) => {
    setForm({ ...form, [field]: event.target.value });
    setServerError("");
  };
  const touch = (field) => () => setTouched({ ...touched, [field]: true });

  const saveDetails = async (event) => {
    event.preventDefault();
    const errors = validateDetails(form, usernameField.problem);
    if (Object.keys(errors).length > 0) {
      setTouched({ firstname: true, lastname: true, username: true, gender: true });
      return;
    }
    setSaving(true);
    setServerError("");
    try {
      const result = await sendUpdate(
        "/profile",
        {
          firstname: form.firstname.trim(),
          lastname: form.lastname.trim(),
          username: form.username.trim(),
          gender: form.gender,
        },
        onSessionEnded
      );
      onSaved(result.profile, result.jwtToken);
      setMode("view");
      setNotice("Your details are updated.");
    } catch (error) {
      setServerError(error.message);
      //taken since it was checked: show the free ones under the field
      if (error.status === 409) usernameField.recheck();
    } finally {
      setSaving(false);
    }
  };

  const passwordErrors = {};
  if (!googleLinked && passwords.current === "") {
    passwordErrors.current = "Enter your current password";
  }
  if (passwords.next.length < 8) {
    passwordErrors.next = "At least 8 characters";
  }
  if (passwords.confirm !== passwords.next) {
    passwordErrors.confirm = "Passwords don't match";
  }

  const savePassword = async (event) => {
    event.preventDefault();
    if (Object.keys(passwordErrors).length > 0) {
      setTouched({ current: true, next: true, confirm: true });
      return;
    }
    setSaving(true);
    setServerError("");
    try {
      await sendUpdate(
        "/profile/password",
        { current_password: passwords.current, new_password: passwords.next },
        onSessionEnded
      );
      setPasswords({ current: "", next: "", confirm: "" });
      setMode("view");
      setNotice("Your password is changed.");
    } catch (error) {
      setServerError(error.message);
    } finally {
      setSaving(false);
    }
  };

  const renderServerError = () =>
    serverError && (
      <p className="details-alert" role="alert">
        <FiAlertCircle aria-hidden="true" /> {serverError}
      </p>
    );

  const renderView = () => (
    <>
      {notice && (
        <p className="details-notice" role="status">
          <FaCheckCircle aria-hidden="true" /> {notice}
        </p>
      )}
      <dl className="profile-details-list">
        {[
          {
            icon: FaUser,
            label: "Full name",
            value: `${capitalize(firstname)} ${capitalize(lastname)}`.trim(),
          },
          { icon: FaAt, label: "Username", value: username },
          { icon: FaEnvelope, label: "Email", value: email },
          { icon: FaVenusMars, label: "Gender", value: getGenderLabel(gender) },
          {
            icon: FaLock,
            label: "Password",
            value: "•".repeat(10),
            action: (
              <button
                type="button"
                className="details-inline-link"
                onClick={startPasswordChange}
              >
                Change
              </button>
            ),
          },
        ].map(({ icon: Icon, label, value, action }) => (
          <div key={label} className="profile-detail">
            <dt>
              <span className="profile-detail-icon" aria-hidden="true">
                <Icon />
              </span>
              {label}
            </dt>
            <dd>
              {value || "—"}
              {action}
            </dd>
          </div>
        ))}
      </dl>
    </>
  );

  const fieldError = (field, errors) =>
    touched[field] && errors[field] ? (
      <p className="details-field-error" id={`${field}-error`}>
        {errors[field]}
      </p>
    ) : null;

  const renderEditForm = () => {
    const errors = validateDetails(form, usernameField.problem);
    //a wrong character or a taken name shows straight away
    const showUsernameError =
      errors.username &&
      (touched.username || form.username.trim().length >= 3);
    const inputProps = (field) => ({
      id: `details-${field}`,
      value: form[field],
      onChange: changeField(field),
      onBlur: touch(field),
      "aria-invalid": Boolean(touched[field] && errors[field]),
      "aria-describedby": `${field}-error`,
    });
    return (
      <form className="details-form" onSubmit={saveDetails} noValidate>
        <div className="details-row">
          <div className="details-field">
            <label htmlFor="details-firstname">First name</label>
            <input type="text" maxLength={50} autoComplete="given-name" {...inputProps("firstname")} />
            {fieldError("firstname", errors)}
          </div>
          <div className="details-field">
            <label htmlFor="details-lastname">Last name</label>
            <input type="text" maxLength={50} autoComplete="family-name" {...inputProps("lastname")} />
            {fieldError("lastname", errors)}
          </div>
        </div>
        <div className="details-field">
          <label htmlFor="details-username">Username</label>
          <div className="details-input-prefix">
            <span aria-hidden="true">@</span>
            <input type="text" maxLength={30} autoComplete="username" {...inputProps("username")} aria-invalid={Boolean(showUsernameError)} />
          </div>
          {showUsernameError && (
            <p className="details-field-error" id="username-error">
              {errors.username}
            </p>
          )}
          <UsernameHelp
            check={usernameField.check}
            onPick={(name) => {
              setForm({ ...form, username: name });
              setServerError("");
            }}
          />
          {form.username.trim() !== username && !errors.username && (
            <p className="details-hint">
              You'll log in with the new username from now on.
            </p>
          )}
        </div>
        <div className="details-field">
          <label htmlFor="details-email">Email</label>
          <div className="details-input-locked">
            <input id="details-email" type="email" value={email || ""} disabled />
            <FaLock aria-hidden="true" />
          </div>
          <p className="details-hint">Your email can't be changed.</p>
        </div>
        <fieldset className="details-field details-gender">
          <legend>Gender</legend>
          <div className="details-choice-group">
            {genderOptions.map((option) => (
              <label
                key={option.value}
                className={`details-choice ${
                  form.gender === option.value ? "selected" : ""
                }`}
              >
                <input
                  type="radio"
                  name="details-gender"
                  value={option.value}
                  checked={form.gender === option.value}
                  onChange={changeField("gender")}
                />
                {option.label}
              </label>
            ))}
          </div>
          {fieldError("gender", errors)}
        </fieldset>
        {renderServerError()}
        <div className="details-buttons">
          <button type="button" className="details-cancel" onClick={cancel} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="details-save" disabled={saving}>
            {saving ? "Saving..." : "Save changes"}
          </button>
        </div>
      </form>
    );
  };

  const renderPasswordForm = () => {
    const passwordInput = (field, label, autoComplete, hint) => (
      <div className="details-field">
        <label htmlFor={`password-${field}`}>{label}</label>
        <input
          id={`password-${field}`}
          type={showPasswords ? "text" : "password"}
          autoComplete={autoComplete}
          maxLength={100}
          value={passwords[field]}
          onChange={(event) => {
            setPasswords({ ...passwords, [field]: event.target.value });
            setServerError("");
          }}
          onBlur={touch(field)}
          aria-invalid={Boolean(touched[field] && passwordErrors[field])}
          aria-describedby={`${field}-error`}
        />
        {hint && <p className="details-hint">{hint}</p>}
        {fieldError(field, passwordErrors)}
      </div>
    );
    return (
      <form className="details-form" onSubmit={savePassword} noValidate>
        {passwordInput(
          "current",
          googleLinked ? "Current password (if you have one)" : "Current password",
          "current-password",
          googleLinked
            ? "You sign in with Google, so you can leave this empty to set a password."
            : null
        )}
        {passwordInput("next", "New password", "new-password")}
        {passwordInput("confirm", "Confirm new password", "new-password")}
        <button
          type="button"
          className="details-inline-link details-show-passwords"
          onClick={() => setShowPasswords(!showPasswords)}
        >
          {showPasswords ? <FiEyeOff aria-hidden="true" /> : <FiEye aria-hidden="true" />}
          {showPasswords ? "Hide passwords" : "Show passwords"}
        </button>
        {renderServerError()}
        <div className="details-buttons">
          <button type="button" className="details-cancel" onClick={cancel} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="details-save" disabled={saving}>
            {saving ? "Saving..." : "Change password"}
          </button>
        </div>
      </form>
    );
  };

  return (
    <section className="profile-card profile-details-card">
      <div className="profile-card-header">
        <h2>
          {mode === "password" ? "Change password" : "Personal details"}
        </h2>
        {mode === "view" && (
          <button type="button" className="profile-link" onClick={startEditing}>
            <FaPen aria-hidden="true" /> Edit
          </button>
        )}
      </div>
      {mode === "view" && renderView()}
      {mode === "edit" && renderEditForm()}
      {mode === "password" && renderPasswordForm()}
    </section>
  );
}

export default PersonalDetails;
