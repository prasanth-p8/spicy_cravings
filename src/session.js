import Cookies from "js-cookie";

//the saved login was refused (expired, signed with an old secret, or its
//account no longer exists): forget it and ask the user to log in again,
//instead of showing the "something went wrong" screen
export const endSession = (history) => {
  Cookies.remove("jwt_token");
  localStorage.removeItem("user_details");
  history.replace({ pathname: "/login", state: { sessionEnded: true } });
};

//true when the server says the saved login is no longer valid
export const isSessionRejected = (response) => response.status === 401;
