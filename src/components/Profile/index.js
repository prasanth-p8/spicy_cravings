import { useState, useEffect } from "react";
import Cookies from "js-cookie";
import Popup from "reactjs-popup";
import Header from "../Header";
import Footer from "../Footer";
import "reactjs-popup/dist/index.css";
import "./index.scss";
import LoadingView from "../LoadingView";
import FailureView from "../FailureView";
import { API_URL } from "../../config";
import UserAvatar from "../UserAvatar";

// "rajini" -> "Rajini"; safe for empty values (Google may give no last name).
const capitalize = (text) =>
  text ? text[0].toUpperCase() + text.slice(1) : "";

const apiConstants = {
  initial: "INITIAL",
  inProgress: "IN_PROGRESS",
  success: "SUCCESS",
  failure: "FAILURE",
};

function Profile(props) {
  const [apiStatus, setApiStatus] = useState({
    status: apiConstants.initial,
    data: null,
  });

  //function to get data from backend using fetch method
  const displayProfileContent = async () => {
    setApiStatus({
      status: apiConstants.inProgress,
      data: null,
    });

    const jwtToken = Cookies.get("jwt_token");
    const url = `${API_URL}/profile`;

    const options = {
      method: "GET",
      headers: {
        authorization: `Bearer ${jwtToken}`,
      },
    };

    const response = await fetch(url, options);

    if (response.ok) {
      const responseData = await response.json();

      setApiStatus({
        status: apiConstants.success,
        data: responseData,
      });
    } else {
      const responseData = await response.text();
      setApiStatus({
        status: apiConstants.failure,
        data: responseData,
      });
    }
  };

  useEffect(() => {
    displayProfileContent();
  }, []);

  const renderSuccessView = () => {
    const { data } = apiStatus;
    const { username, firstname, lastname, email, gender, picture } = data;

    const logoutUser = () => {
      const { history } = props;
      Cookies.remove("jwt_token");
      localStorage.removeItem("user_details");
      history.replace("/login");
    };

    return (
      <>
        <Header />
        <section className="profile-main-contaier page-enter">
          <div className="profile-user-container">
            <UserAvatar
              picture={picture}
              gender={gender}
              size={96}
              className="profile-avatar-icon"
            />
            <div className="profile-user-details">
              <p>
                {capitalize(firstname)} {capitalize(lastname)}
              </p>
              <p>{email}</p>
            </div>
          </div>
          <div>
            <h1>Account</h1>
            <hr />
            <p>Username: {capitalize(username)}</p>
            <hr />
            <p>Password: {"*".repeat(10)}</p>
            <hr />
          </div>
          <div className="logout-button-container">
            <Popup
              modal
              trigger={
                <button className="button logout-button">
                  Logout
                </button>
              }
            >
              {(close) => (
                <>
                  <div className="logout-popup-container">
                    <h3>Are you sure you want to logout?</h3>
                    <div className="logout-popup-button">
                      <button
                        type="button"
                        className="button confirm-button"
                        onClick={logoutUser}
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        className="button cancel-button"
                        onClick={() => close()}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </>
              )}
            </Popup>
          </div>
        </section>
        <Footer />
      </>
    );
  };

  const renderLoadingView = () => <LoadingView />;

  const renderFailureView = () => (
    <FailureView reload={displayProfileContent} />
  );

  const renderProfilePage = () => {
    const { status } = apiStatus;
    switch (status) {
      case apiConstants.inProgress:
        return renderLoadingView();
      case apiConstants.success:
        return renderSuccessView();
      case apiConstants.failure:
        return renderFailureView();
      default:
        return null;
    }
  };

  return renderProfilePage();
}

export default Profile;
