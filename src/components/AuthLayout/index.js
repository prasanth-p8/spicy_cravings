import { GiChiliPepper } from "react-icons/gi";
import { FiTruck, FiClock } from "react-icons/fi";
import "./index.scss";

const perks = [
  { icon: GiChiliPepper, text: "Fresh, spicy food made to order" },
  { icon: FiTruck, text: "Fast delivery to your door" },
  { icon: FiClock, text: "Track every order in one place" },
];

//shared frame for the Login and Register pages: brand panel + form panel
function AuthLayout({ title, subtitle, children }) {
  return (
    <section className="auth-page">
      <div className="auth-shell">
        <aside className="auth-brand">
          <div className="auth-brand-logo">
            <img
              src="https://res.cloudinary.com/dlefoxknm/image/upload/v1722442571/restaurant_logo_spicy_craving_fsxrpn.jpg"
              alt="restaurant_logo"
              className="website-logo"
            />
            <span className="website-name">Spicy Cravings</span>
          </div>
          <p className="auth-brand-tagline">
            The right place for your <span>spicy cravings</span> 🌶️
          </p>
          <ul className="auth-perks">
            {perks.map(({ icon: Icon, text }) => (
              <li key={text}>
                <span className="auth-perk-icon" aria-hidden="true">
                  <Icon />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </aside>
        <div className="auth-form-pane">
          <h1 className="auth-title">{title}</h1>
          {subtitle && <p className="auth-subtitle">{subtitle}</p>}
          {children}
        </div>
      </div>
    </section>
  );
}

export default AuthLayout;
