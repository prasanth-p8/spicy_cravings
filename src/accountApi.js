import Cookies from "js-cookie";
import { API_URL } from "./config";
import { readServerError } from "./serverError";

//who is logged in, or null
export const getUsername = () => {
  try {
    const userDetails = JSON.parse(localStorage.getItem("user_details"));
    return userDetails && userDetails.username ? userDetails.username : null;
  } catch (error) {
    return null;
  }
};

//calls the API as the logged-in user; resolves to the reply, or throws with
//the server's reason
export const accountRequest = async (path, method = "GET", body) => {
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        authorization: `Bearer ${Cookies.get("jwt_token")}`,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    throw new Error("Could not reach the server. Please try again.");
  }
  if (!response.ok) {
    throw new Error(await readServerError(response));
  }
  return response.json();
};
