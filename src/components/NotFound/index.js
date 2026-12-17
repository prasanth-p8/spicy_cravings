import { Link, useHistory } from "react-router-dom";
import { FiHome, FiBookOpen, FiArrowLeft } from "react-icons/fi";

import "./index.scss";

function NotFound() {
  const history = useHistory();
  //only offer "Go back" when there is a page in this tab to go back to
  const canGoBack = window.history.length > 1;

  return (
    <main className="not-found-main-container">
      <Link to="/" className="not-found-brand">
        <img
          src="https://res.cloudinary.com/dlefoxknm/image/upload/v1722442571/restaurant_logo_spicy_craving_fsxrpn.jpg"
          alt="restaurant_logo"
          className="website-logo"
        />
        <span>Spicy Cravings</span>
      </Link>
      <div className="not-found-sub-container">
        <img
          src="https://res.cloudinary.com/dlefoxknm/image/upload/v1723305853/NotFoundImg_nnbrbo.jpg"
          alt="404 error, page not found"
          className="not-found-image"
        />
        <h1 className="not-found-heading">
          Whoops, nothing <span>delicious</span> to find here.
        </h1>
        <p className="not-found-description">
          Seems like the page you were trying to find is no longer available.
        </p>
        <div className="not-found-actions">
          <Link to="/" className="not-found-primary">
            <FiHome aria-hidden="true" /> Go home
          </Link>
          <Link to="/menu" className="not-found-secondary">
            <FiBookOpen aria-hidden="true" /> Browse menu
          </Link>
        </div>
        {canGoBack && (
          <button
            type="button"
            className="not-found-back"
            onClick={() => history.goBack()}
          >
            <FiArrowLeft aria-hidden="true" /> Go back to the previous page
          </button>
        )}
      </div>
    </main>
  );
}

export default NotFound;
