import { Link, useLocation } from "react-router-dom";
import { FiRefreshCw, FiHome } from "react-icons/fi";
import "./index.scss";
//served from the public folder
const failureImage = `${process.env.PUBLIC_URL}/Assets/Images/Background/failure-view-bg.jpg`;

//"inline": shown inside a page under the header instead of filling the screen
function FailureView({ reload, inline = false }) {
  const { pathname } = useLocation();

  return (
    <div
      className={`failure-view-container ${inline ? "failure-view-inline" : ""}`}
      role="alert"
    >
      <div className="failure-view-sub-container">
        <img
          src={failureImage}
          alt="A dropped ice cream cone next to a food truck"
          className="failure-view-image"
        />
        <h1 className="failure-view-heading">
          Oops! <span>Something went wrong.</span>
        </h1>
        <p className="failure-view-text">
          We couldn't load this page. Check your internet connection and try
          again.
        </p>
        <div className="failure-view-actions">
          <button
            type="button"
            className="failure-view-try-again-button"
            onClick={reload}
          >
            <FiRefreshCw aria-hidden="true" /> Try Again
          </button>
          {pathname !== "/" && (
            <Link to="/" className="failure-view-home-link">
              <FiHome aria-hidden="true" /> Go home
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

export default FailureView;
