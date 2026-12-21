import { SLOW_SERVER_NOTE, useSlowNotice } from "../../slowServer";
import "./index.scss";

//"inline": shown inside a page under the header instead of filling the screen
function LoadingView({ inline = false, message = "Cooking up something tasty" }) {
  const slow = useSlowNotice();
  return (
    <div
      className={`loading-view-container ${inline ? "loading-view-inline" : ""}`}
      role="status"
      aria-live="polite"
    >
      <div className="loading-spinner" aria-hidden="true">
        <span className="loading-ring" />
        <img
          src="https://res.cloudinary.com/dlefoxknm/image/upload/v1722442571/restaurant_logo_spicy_craving_fsxrpn.jpg"
          alt=""
          className="loading-logo"
        />
      </div>
      <p className="loading-text">
        {message}
        <span className="loading-dots" aria-hidden="true">
          <span>.</span>
          <span>.</span>
          <span>.</span>
        </span>
      </p>
      {slow && <p className="loading-slow-note">{SLOW_SERVER_NOTE}</p>}
      <div className="loading-food" aria-hidden="true">
        <span>🍕</span>
        <span>🍔</span>
        <span>🍟</span>
        <span>🥤</span>
      </div>
    </div>
  );
}

export default LoadingView;
