import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import Cookies from "js-cookie";
import Popup from "reactjs-popup";
import { format } from "date-fns";
import {
  FaPen,
  FaTrashAlt,
  FaMapMarkedAlt,
  FaCheckCircle,
} from "react-icons/fa";
import { FiLogOut, FiChevronRight, FiPlus } from "react-icons/fi";
import { IoMdClose } from "react-icons/io";
import Header from "../Header";
import Footer from "../Footer";
import "reactjs-popup/dist/index.css";
import "./index.scss";
import LoadingView from "../LoadingView";
import FailureView from "../FailureView";
import { API_URL } from "../../config";
import { endSession, isSessionRejected } from "../../session";
import {
  loadAddresses,
  openAddressModal,
  removeAddress,
  selectAddress,
  selectDeliveryAddress,
  selectSavedAddresses,
} from "../../reducers/addressSlice";
import { getTagIcon } from "../AddressModal";
import DeleteAddressConfirm from "../DeleteAddressConfirm";
import PersonalDetails from "./PersonalDetails";
import ProfilePhoto from "./ProfilePhoto";

// "rajini" -> "Rajini"; safe for empty values (Google may give no last name).
const capitalize = (text) =>
  text ? text[0].toUpperCase() + text.slice(1) : "";

//order totals shown on the profile, worked out from the order history
const getOrderStats = (orders) => {
  let totalSpent = 0;
  let totalItems = 0;
  const dishCounts = {};
  orders.forEach((order) => {
    totalSpent += Number(order.total_amount) || 0;
    (order.cart_items || []).forEach((item) => {
      const quantity = Number(item.quantity) || 1;
      totalItems += quantity;
      dishCounts[item.itemName] = (dishCounts[item.itemName] || 0) + quantity;
    });
  });
  const favouriteDish = Object.keys(dishCounts).sort(
    (a, b) => dishCounts[b] - dishCounts[a]
  )[0];
  const lastOrderDate = orders.length > 0 ? new Date(orders[0].order_placed) : null;
  return {
    totalOrders: orders.length,
    totalSpent,
    totalItems,
    favouriteDish,
    lastOrder:
      lastOrderDate && !Number.isNaN(lastOrderDate.getTime())
        ? format(lastOrderDate, "dd MMM yyyy")
        : null,
  };
};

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
  //null while loading or if the order history could not be loaded
  const [orderStats, setOrderStats] = useState(null);
  //id of the saved address waiting for "Delete" to be confirmed
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  //note after uploading or removing a photo: { type: "success" | "error", text }
  const [photoMessage, setPhotoMessage] = useState(null);

  const savedAddresses = useSelector(selectSavedAddresses);
  const deliveryAddress = useSelector(selectDeliveryAddress);
  const addressStatus = useSelector((state) => state.addresses.status);
  const addressError = useSelector((state) => state.addresses.error);
  const dispatch = useDispatch();

  //the order stats are extra: if they fail, the rest of the profile still shows
  const loadOrderStats = async () => {
    try {
      const response = await fetch(`${API_URL}/order-history`, {
        method: "GET",
        headers: { authorization: `Bearer ${Cookies.get("jwt_token")}` },
      });
      if (response.ok) {
        setOrderStats(getOrderStats(await response.json()));
      }
    } catch (error) {
      setOrderStats(null);
    }
  };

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

    let response;
    try {
      response = await fetch(url, options);
    } catch (error) {
      //server unreachable: show the failure view instead of loading forever
      setApiStatus({ status: apiConstants.failure, data: null });
      return;
    }

    if (isSessionRejected(response)) {
      endSession(props.history);
      return;
    }
    if (response.ok) {
      //an empty answer means the logged-in account no longer exists
      const text = await response.text();
      if (text === "") {
        endSession(props.history);
        return;
      }
      const responseData = JSON.parse(text);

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
    loadOrderStats();
    //load once when the page opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  //order totals shown along the bottom of the profile banner
  const renderOrderStats = () => {
    if (!orderStats) return null;
    const { totalOrders, totalSpent, totalItems, favouriteDish, lastOrder } =
      orderStats;
    const stats = [
      { label: "Orders", value: totalOrders },
      { label: "Total spent", value: `₹ ${totalSpent}` },
      { label: "Items ordered", value: totalItems },
      { label: "Favourite dish", value: favouriteDish || "—", isText: true },
    ];
    return (
      <div className="profile-hero-stats">
        <ul className="profile-stats-list">
          {stats.map((stat) => (
            <li
              key={stat.label}
              className={`profile-stat ${stat.isText ? "profile-stat-text" : ""}`}
            >
              <p className="profile-stat-value" title={String(stat.value)}>
                {stat.value}
              </p>
              <p className="profile-stat-label">{stat.label}</p>
            </li>
          ))}
        </ul>
        <div className="profile-hero-footer">
          <span>
            {lastOrder ? `Last order on ${lastOrder}` : "No orders yet"}
          </span>
          <Link to="/order-history" className="profile-hero-link">
            View order history <FiChevronRight aria-hidden="true" />
          </Link>
        </div>
      </div>
    );
  };

  const renderSavedAddresses = () => (
    <section className="profile-card profile-addresses-card">
      <div className="profile-card-header">
        <h2>Saved addresses</h2>
        <button
          type="button"
          className="profile-link"
          onClick={() => dispatch(openAddressModal({ type: "add" }))}
        >
          <FiPlus aria-hidden="true" /> Add address
        </button>
      </div>
      {addressError && (
        <p className="profile-address-error" role="alert">
          {addressError}
        </p>
      )}
      {addressStatus === "loading" ? (
        <p className="profile-muted">Loading your addresses...</p>
      ) : addressStatus === "error" ? (
        <p className="profile-muted">
          Couldn't load your addresses.{" "}
          <button
            type="button"
            className="profile-link"
            onClick={() => dispatch(loadAddresses(true))}
          >
            Try again
          </button>
        </p>
      ) : savedAddresses.length === 0 ? (
        <p className="profile-muted">
          No saved addresses yet. Add one to get your food delivered faster.
        </p>
      ) : (
        <ul className="profile-address-list">
          {savedAddresses.map((each) => {
            const TagIcon = getTagIcon(each.tag);
            const isDefault = deliveryAddress && deliveryAddress.id === each.id;
            const hasPin = each.lat !== null && each.lat !== undefined;
            return (
              <li
                key={each.id}
                className={`profile-address ${isDefault ? "default" : ""}`}
              >
                <span className="profile-address-icon" aria-hidden="true">
                  <TagIcon />
                </span>
                <div className="profile-address-body">
                  <p className="profile-address-tag">
                    {each.tag}
                    {isDefault && (
                      <span className="profile-address-badge">
                        <FaCheckCircle /> Delivering here
                      </span>
                    )}
                  </p>
                  <p className="profile-address-line">{each.address}</p>
                  <div className="profile-address-actions">
                    {!isDefault && (
                      <button
                        type="button"
                        className="primary"
                        onClick={() =>
                          dispatch(selectAddress(each.id)).catch(() => {})
                        }
                      >
                        Deliver here
                      </button>
                    )}
                    {hasPin && (
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${each.lat},${each.lng}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <FaMapMarkedAlt /> View on map
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        dispatch(openAddressModal({ type: "edit", id: each.id }))
                      }
                    >
                      <FaPen /> Edit
                    </button>
                    <button
                      type="button"
                      className="danger"
                      onClick={() => setConfirmDeleteId(each.id)}
                      aria-expanded={confirmDeleteId === each.id}
                    >
                      <FaTrashAlt /> Delete
                    </button>
                  </div>
                  {confirmDeleteId === each.id && (
                    <DeleteAddressConfirm
                      address={each}
                      addresses={savedAddresses}
                      deliveryAddress={deliveryAddress}
                      onCancel={() => setConfirmDeleteId(null)}
                      onConfirm={() => {
                        setConfirmDeleteId(null);
                        //a failure puts the address back and shows why above
                        dispatch(removeAddress(each.id)).catch(() => {});
                      }}
                    />
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );

  const renderSuccessView = () => {
    const { data } = apiStatus;
    const { username, firstname, lastname, email, gender, picture } = data;

    //edited details are back from the server: show them everywhere. A new
    //username comes with a new login token, since logins carry the username.
    const saveDetails = (profile, jwtToken) => {
      if (jwtToken) {
        Cookies.set("jwt_token", jwtToken, { expires: 30 });
      }
      localStorage.setItem(
        "user_details",
        JSON.stringify({
          username: profile.username,
          gender: profile.gender,
          picture: profile.picture,
        })
      );
      setApiStatus({ status: apiConstants.success, data: profile });
      //saved addresses belong to the account, now under its new name
      if (jwtToken) dispatch(loadAddresses(true));
    };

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
          <div className="profile-hero">
            <div className="profile-user-container">
              <ProfilePhoto
                picture={picture}
                gender={gender}
                onSaved={(profile) => saveDetails(profile, null)}
                onMessage={setPhotoMessage}
                onSessionEnded={() => endSession(props.history)}
              />
              <div className="profile-user-details">
                <p className="profile-hero-greeting">Welcome back,</p>
                <h1 className="profile-hero-name">
                  {capitalize(firstname)} {capitalize(lastname)}
                </h1>
                <p className="profile-hero-meta">
                  <span>@{username}</span>
                  <span className="profile-hero-email">{email}</span>
                </p>
                {photoMessage && (
                  <p
                    className={`profile-photo-message ${photoMessage.type}`}
                    role={photoMessage.type === "error" ? "alert" : "status"}
                  >
                    {photoMessage.text}
                  </p>
                )}
              </div>
            </div>
            {renderOrderStats()}
          </div>
          <div className="profile-grid">
          <PersonalDetails
            data={data}
            onSaved={saveDetails}
            onSessionEnded={() => endSession(props.history)}
          />
          {renderSavedAddresses()}
          <section className="profile-card profile-account-card">
            <div className="profile-account-text">
              <h2>Sign out</h2>
              <p className="profile-muted">
                Log out of Spicy Cravings on this device.
              </p>
            </div>
          <div className="logout-button-container">
            <Popup
              modal
              className="logout"
              trigger={
                <button className="button logout-button">
                  <FiLogOut /> Logout
                </button>
              }
            >
              {(close) => (
                <div
                  className="logout-popup-container"
                  role="alertdialog"
                  aria-labelledby="logoutHeading"
                  aria-describedby="logoutText"
                >
                  <button
                    type="button"
                    className="logout-popup-close"
                    aria-label="Close"
                    onClick={() => close()}
                  >
                    <IoMdClose />
                  </button>
                  <div className="logout-popup-icon">
                    <FiLogOut />
                  </div>
                  <h3 id="logoutHeading">Leaving so soon?</h3>
                  <p id="logoutText" className="logout-popup-text">
                    Are you sure you want to logout? You'll need to sign in
                    again to order. Your saved addresses stay in your account.
                  </p>
                  <div className="logout-popup-button">
                    <button
                      type="button"
                      className="logout-popup-cancel"
                      onClick={() => close()}
                    >
                      Stay
                    </button>
                    <button
                      type="button"
                      className="logout-popup-confirm"
                      onClick={logoutUser}
                    >
                      Yes, logout
                    </button>
                  </div>
                </div>
              )}
            </Popup>
          </div>
          </section>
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
