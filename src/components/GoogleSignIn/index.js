import { useState } from "react";
import { useHistory } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";
import Cookies from "js-cookie";

import "./index.scss";
import { API_URL } from "../../config";
import { readServerError } from "../../serverError";

// "Continue with Google" for the Login and Register pages. The first sign-in
// creates the account, later ones log in to it.
function GoogleSignIn({ text = "continue_with" }) {
  const history = useHistory();
  const [errorMsg, setErrorMsg] = useState("");
  const [signingIn, setSigningIn] = useState(false);

  const onGoogleSuccess = async ({ credential }) => {
    setErrorMsg("");
    setSigningIn(true);
    try {
      const response = await fetch(`${API_URL}/auth/google`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credential }),
      });
      if (response.ok) {
        const { jwtToken } = await response.json();
        Cookies.set("jwt_token", jwtToken, { expires: 30 });
        history.replace("/");
        return;
      }
      setErrorMsg(await readServerError(response));
    } catch (e) {
      setErrorMsg("Could not reach the server. Please try again.");
    }
    setSigningIn(false);
  };

  return (
    <div className="google-sign-in">
      <div className="google-divider">
        <span>or</span>
      </div>
      <div className={`google-button-wrapper ${signingIn ? "signing-in" : ""}`}>
        <GoogleLogin
          onSuccess={onGoogleSuccess}
          onError={() => setErrorMsg("Google sign-in was cancelled or failed")}
          text={text}
          shape="pill"
          theme="outline"
          size="large"
          width="260"
        />
      </div>
      {signingIn && <p className="google-status">Signing you in...</p>}
      {errorMsg !== "" && <p className="google-error">*{errorMsg}</p>}
    </div>
  );
}

export default GoogleSignIn;
