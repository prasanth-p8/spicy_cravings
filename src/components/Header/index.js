import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, NavLink } from "react-router-dom";
import {
  FiMenu,
  FiX,
  FiHome,
  FiBookOpen,
  FiShoppingBag,
  FiInfo,
  FiUser,
  FiChevronRight,
  FiEdit2,
  FiArrowRight,
} from "react-icons/fi";
import { ImLocation2 } from "react-icons/im";
import { TbReceipt } from "react-icons/tb";

import "./index.scss";
import { loadCart, selectCart } from "../../reducers/cartSlice";
import {
  loadAddresses,
  openAddressModal,
  selectDeliveryAddress,
} from "../../reducers/addressSlice";
import UserAvatar from "../UserAvatar";
import AddressModal, { getTagIcon } from "../AddressModal";

// Tamil Nadu district dropdown, replaced by the delivery address picker below.
// Kept for reference; it is no longer rendered.
/*
const locationList = [
  { id: 0, name: "Ariyalur" },
  { id: 1, name: "Chengalpattu" },
  { id: 2, name: "Chennai" },
  { id: 3, name: "Coimbatore" },
  { id: 4, name: "Cuddalore" },
  { id: 5, name: "Dharmapuri" },
  { id: 6, name: "Dindigul" },
  { id: 7, name: "Erode" },
  { id: 8, name: "Kallakurichi" },
  { id: 9, name: "Kancheepuram" },
  { id: 10, name: "Karur" },
  { id: 11, name: "Krishnagiri" },
  { id: 12, name: "Madurai" },
  { id: 13, name: "Mayiladuthurai" },
  { id: 14, name: "Nagapattinam" },
  { id: 15, name: "Nagercoil" },
  { id: 16, name: "Namakkal" },
  { id: 17, name: "Perambalur" },
  { id: 18, name: "Puducherry" },
  { id: 19, name: "Pudukkottai" },
  { id: 20, name: "Ramanathapuram" },
  { id: 21, name: "Ranipet" },
  { id: 22, name: "Salem" },
  { id: 23, name: "Sivagangai" },
  { id: 24, name: "Tenkasi" },
  { id: 25, name: "Thanjavur" },
  { id: 26, name: "Theni" },
  { id: 27, name: "Thiruvallur" },
  { id: 28, name: "Thiruvarur" },
  { id: 29, name: "Thoothukudi" },
  { id: 30, name: "Tiruchirappalli" },
  { id: 31, name: "Tirunelveli" },
  { id: 32, name: "Tirupathur" },
  { id: 33, name: "Tiruppur" },
  { id: 34, name: "Tiruvannamalai" },
  { id: 35, name: "Udagamandalam" },
  { id: 36, name: "Vellore" },
  { id: 37, name: "Viluppuram" },
  { id: 38, name: "Virudhunagar" },
];
*/

//pages in the phone menu, in order
const sidebarLinks = [
  { to: "/", label: "Home", icon: FiHome, exact: true },
  { to: "/about", label: "About Us", icon: FiInfo },
  { to: "/menu", label: "Menu", icon: FiBookOpen },
  { to: "/cart", label: "Cart", icon: FiShoppingBag, showCount: true },
  { to: "/order-history", label: "Order History", icon: TbReceipt },
  { to: "/profile", label: "Profile", icon: FiUser },
];

const Header = () => {
  const [showSidebar, setShowSidebar] = useState(false);

  const cart = useSelector(selectCart);
  const deliveryAddress = useSelector(selectDeliveryAddress);
  const dispatch = useDispatch();

  //show the logged in user's own saved addresses and cart
  useEffect(() => {
    dispatch(loadAddresses());
    dispatch(loadCart());
  }, [dispatch]);

  //while the phone menu is open: Esc closes it and the page behind can't scroll
  useEffect(() => {
    if (!showSidebar) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setShowSidebar(false);
    };
    window.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [showSidebar]);

  const DeliveryTagIcon = deliveryAddress
    ? getTagIcon(deliveryAddress.tag)
    : ImLocation2;

  const closeSidebar = () => setShowSidebar(false);

  //number of different dishes in the cart, shown on the Cart links
  const cartCount = cart.length;

  //getting user details from localStorage
  const userDetails = JSON.parse(localStorage.getItem("user_details"));
  const { gender, username, picture } = userDetails;
  const displayName = username[0].toUpperCase() + username.slice(1);

  return (
    <header>
      <div className="header-main-container">
        <Link to="/" className="header-brand" aria-label="Spicy Cravings home">
          <img
            src="https://res.cloudinary.com/dlefoxknm/image/upload/v1722442571/restaurant_logo_spicy_craving_fsxrpn.jpg"
            alt="restaurant_logo"
            className="website-logo"
          />
          <span className="header-brand-name">Spicy Cravings</span>
        </Link>
        <nav className="nav-bar">
          <button
            type="button"
            className="location-select-container delivery-address-button"
            onClick={() => dispatch(openAddressModal())}
            title={deliveryAddress ? deliveryAddress.address : undefined}
          >
            <span className="delivery-address-icon" aria-hidden="true">
              <DeliveryTagIcon size={15} />
            </span>
            <span className="delivery-address-text">
              {deliveryAddress ? (
                <>
                  <span className="delivery-address-tag">
                    {deliveryAddress.tag}
                  </span>
                  <span className="delivery-address-line">
                    {deliveryAddress.address}
                  </span>
                </>
              ) : (
                <span className="delivery-address-tag">Add address</span>
              )}
            </span>
          </button>
          <ul className="nav-bar-desktop">
            <li>
              <NavLink
                exact
                className="desktop-nav-items"
                activeClassName="active-nav-item"
                to="/"
              >
                Home
              </NavLink>
            </li>
            <li>
              <NavLink
                className="desktop-nav-items"
                activeClassName="active-nav-item"
                to="/about"
              >
                About Us
              </NavLink>
            </li>
            <li>
              <NavLink
                className="desktop-nav-items"
                activeClassName="active-nav-item"
                to="/menu"
              >
                Menu
              </NavLink>
            </li>
            <li>
              <NavLink
                className="desktop-nav-items"
                activeClassName="active-nav-item"
                to="/cart"
              >
                Cart
                {cartCount > 0 && (
                  <span key={cartCount} className="cart-item-count">
                    {cartCount}
                  </span>
                )}
              </NavLink>
            </li>
            <li>
              <NavLink
                to="/order-history"
                className="desktop-nav-items nav-orders-link"
                activeClassName="active-nav-item"
                title="Order history"
              >
                <TbReceipt aria-hidden="true" />
                Orders
              </NavLink>
            </li>
            <li>
              <NavLink
                to="/profile"
                className="nav-avatar-link"
                activeClassName="active-nav-icon"
                title="Profile"
                aria-label="Profile"
              >
                <UserAvatar
                  picture={picture}
                  gender={gender}
                  size={38}
                  className="avatar-navbar-icon"
                />
              </NavLink>
            </li>
          </ul>
          <button
            type="button"
            className="show-hamburger"
            onClick={() => setShowSidebar(true)}
            aria-label="Open menu"
            aria-expanded={showSidebar}
            aria-controls="header-sidebar"
          >
            <FiMenu />
            {cartCount > 0 && (
              <span className="hamburger-cart-dot" aria-hidden="true" />
            )}
          </button>
        </nav>
      </div>
      <div
        className={`sidebar-backdrop ${showSidebar ? "show-backdrop" : ""}`}
        onClick={closeSidebar}
        aria-hidden="true"
      />
      <aside
        id="header-sidebar"
        className={`sidebar-container ${showSidebar ? "show-sidebar" : ""}`}
        aria-label="Menu"
        aria-hidden={!showSidebar}
        inert={showSidebar ? undefined : ""}
      >
        <div className="sidebar-top">
          <button
            type="button"
            className="close-button"
            onClick={closeSidebar}
            aria-label="Close menu"
          >
            <FiX />
          </button>
          <Link to="/profile" className="sidebar-user-container" onClick={closeSidebar}>
            <UserAvatar
              picture={picture}
              gender={gender}
              size={64}
              className="sidebar-avatar"
            />
            <span className="sidebar-user-text">
              <span className="sidebar-greeting">Hi there,</span>
              <span className="sidebar-username">{displayName}</span>
              <span className="sidebar-profile-link">
                View profile <FiChevronRight aria-hidden="true" />
              </span>
            </span>
          </Link>
        </div>
        <button
          type="button"
          className="sidebar-address"
          onClick={() => {
            closeSidebar();
            dispatch(openAddressModal());
          }}
        >
          <span className="sidebar-address-icon" aria-hidden="true">
            <DeliveryTagIcon />
          </span>
          <span className="sidebar-address-text">
            <span className="sidebar-address-label">
              {deliveryAddress
                ? `Delivering to ${deliveryAddress.tag}`
                : "No delivery address yet"}
            </span>
            <span className="sidebar-address-line">
              {deliveryAddress ? deliveryAddress.address : "Add one to order"}
            </span>
          </span>
          <FiEdit2 className="sidebar-address-edit" aria-hidden="true" />
        </button>
        <ul className="sidebar-menu-items">
          {sidebarLinks.map(({ to, label, icon: Icon, exact, showCount }) => (
            <li key={to}>
              <NavLink
                exact={exact}
                to={to}
                className="sidebar-item"
                activeClassName="sidebar-item-active"
                onClick={closeSidebar}
              >
                <span className="sidebar-logo-icon-container" aria-hidden="true">
                  <Icon />
                </span>
                <span className="sidebar-menu-content">{label}</span>
                {showCount && cartCount > 0 && (
                  <span className="cart-item-count">{cartCount}</span>
                )}
                <FiChevronRight className="sidebar-item-arrow" aria-hidden="true" />
              </NavLink>
            </li>
          ))}
        </ul>
        <Link to="/menu" className="sidebar-cta" onClick={closeSidebar}>
          <span>
            <span className="sidebar-cta-title">Hungry? 🌶️</span>
            <span className="sidebar-cta-text">Order your favourites now</span>
          </span>
          <FiArrowRight aria-hidden="true" />
        </Link>
      </aside>
      <AddressModal />
    </header>
  );
};

export default Header;
