import { useCallback, useEffect, useRef, useState } from "react";
import { API_URL } from "./config";

//username rules shared by the Register and Profile pages: letters and
//numbers only, and never an email address (the server checks the same
//rules, in backend/usernames.js). Returns the problem, or "" when fine.
export const getUsernameProblem = (username) => {
  if (username === "") return "Choose a username";
  if (username.includes("@")) return "Username can't be an email address";
  if (/[^A-Za-z0-9]/.test(username)) {
    return "Use only letters and numbers, no spaces or special characters";
  }
  if (username.length < 3 || username.length > 30) {
    return "Use 3 to 30 letters or numbers";
  }
  return "";
};

//checks a username while it is typed, and asks the server whether it is free.
//ownUsername: the user's present name on the Profile page. Keeping it is
//always fine, even if it was made before these rules.
//Gives { problem, check, recheck }; check is the server's answer
//({ available, problem, suggestions }) about the name in the field, or null.
export const useUsernameCheck = ({
  username,
  firstname,
  lastname,
  ownUsername = "",
}) => {
  const typed = username.trim();
  const [answer, setAnswer] = useState(null);
  const latest = useRef({});
  latest.current = { typed, firstname, lastname };

  const recheck = useCallback(async () => {
    const asked = latest.current;
    try {
      const response = await fetch(`${API_URL}/username-check`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: asked.typed,
          firstname: asked.firstname,
          lastname: asked.lastname,
        }),
      });
      if (!response.ok) return;
      const result = await response.json();
      //ignore an answer about a name that has been changed since
      if (latest.current.typed === asked.typed) {
        setAnswer({ username: asked.typed, ...result });
      }
    } catch (error) {
      //the username is checked again when the form is sent
    }
  }, []);

  const unchanged = ownUsername !== "" && typed === ownUsername;
  //only capitals differ from the user's own name: it isn't "taken"
  const isOwn = typed.toLowerCase() === ownUsername.toLowerCase();
  const formProblem = unchanged ? "" : getUsernameProblem(typed);
  const shouldAsk =
    typed.length >= 3 && !unchanged && !(isOwn && formProblem === "");

  //ask the server shortly after the user stops typing
  useEffect(() => {
    if (!shouldAsk) return undefined;
    const timer = setTimeout(recheck, 400);
    return () => clearTimeout(timer);
  }, [typed, shouldAsk, recheck]);

  const check =
    shouldAsk && answer && answer.username === typed ? answer : null;
  const problem =
    formProblem || (check && !check.available ? check.problem : "");
  return { problem, check, recheck };
};
