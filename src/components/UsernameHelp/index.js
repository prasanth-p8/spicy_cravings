import { FiCheckCircle } from "react-icons/fi";
import "./index.scss";

//under a username field: "ravi is available", or free names to pick from.
//check: the server's answer from useUsernameCheck
function UsernameHelp({ check, onPick }) {
  if (!check) return null;
  if (check.available) {
    return (
      <p className="username-ok" role="status">
        <FiCheckCircle aria-hidden="true" /> {check.username} is available
      </p>
    );
  }
  if (check.suggestions.length === 0) return null;
  return (
    <div
      className="username-suggestions"
      role="group"
      aria-label="Available usernames"
    >
      <span>Available:</span>
      {check.suggestions.map((name) => (
        <button key={name} type="button" onClick={() => onPick(name)}>
          {name}
        </button>
      ))}
    </div>
  );
}

export default UsernameHelp;
