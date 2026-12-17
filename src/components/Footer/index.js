import { Link } from "react-router-dom";
import { FiMail, FiPhone, FiArrowRight, FiArrowUp } from "react-icons/fi";
import { FaInstagram } from "react-icons/fa";
import "./index.scss";

const footerColumns = [
  {
    title: "Main Menu",
    links: [
      { to: "/", label: "Home" },
      { to: "/menu", label: "Menu" },
      { to: "/cart", label: "Cart" },
    ],
  },
  {
    title: "Useful links",
    links: [
      { to: "/about", label: "About us" },
      { to: "/order-history", label: "Order History" },
      { to: "/profile", label: "Profile" },
    ],
  },
];

function Footer() {
  return (
    <footer className="footer-main-container">
      <div className="footer-inner">
        <div className="footer-brand reveal" style={{ "--reveal-delay": "0.00s" }}>
          <Link to="/" className="footer-brand-logo">
            <img
              src="https://res.cloudinary.com/dlefoxknm/image/upload/v1722442571/restaurant_logo_spicy_craving_fsxrpn.jpg"
              alt="restaurant_logo"
              className="website-logo"
            />
            <span className="footer-brand-name">Spicy Cravings</span>
          </Link>
          <p className="footer-tagline">
            Savor the artistry where every dish is a culinary masterpiece
          </p>
          <Link to="/menu" className="footer-order-button">
            Order Now <FiArrowRight aria-hidden="true" />
          </Link>
        </div>
        {footerColumns.map(({ title, links }, index) => (
          <nav
            key={title}
            className="footer-column reveal"
            style={{ "--reveal-delay": `${0.12 * (index + 1)}s` }}
            aria-label={title}
          >
            <h2 className="footer-heading">{title}</h2>
            <ul className="footer-links">
              {links.map(({ to, label }) => (
                <li key={to}>
                  <Link to={to} className="footer-list-link">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
        <div className="footer-column footer-contact reveal" style={{ "--reveal-delay": "0.36s" }}>
          <h2 className="footer-heading">Contact Us</h2>
          <ul className="footer-links">
            <li>
              <a href="mailto:spicycravings@gmail.com" className="footer-contact-link">
                <span className="footer-contact-icon" aria-hidden="true">
                  <FiMail />
                </span>
                spicycravings@gmail.com
              </a>
            </li>
            <li>
              <a href="tel:+916382490134" className="footer-contact-link">
                <span className="footer-contact-icon" aria-hidden="true">
                  <FiPhone />
                </span>
                +91 63824 90134
              </a>
            </li>
            <li>
              <a
                href="https://www.instagram.com/spicycravingspondy/"
                className="footer-contact-link instagram-link"
                target="_blank"
                rel="noopener noreferrer"
              >
                <span className="footer-contact-icon" aria-hidden="true">
                  <FaInstagram />
                </span>
                Instagram
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="footer-bottom">
        <p className="copyright-footer">
          Copyright &copy; 2026 Spicy Cravings | All rights reserved
        </p>
        <button
          type="button"
          className="footer-top-button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        >
          Back to top <FiArrowUp aria-hidden="true" />
        </button>
      </div>
    </footer>
  );
}

export default Footer;
