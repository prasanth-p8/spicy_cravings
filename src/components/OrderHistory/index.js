import { useState, useEffect } from "react";
import { Link, useHistory } from "react-router-dom";
import Cookies from "js-cookie";
import { format } from "date-fns";
import { FiChevronDown, FiClock, FiShoppingBag } from "react-icons/fi";
import { TbReceipt } from "react-icons/tb";
import { getTagIcon } from "../AddressModal";
import Header from "../Header";
import Footer from "../Footer";
import LoadingView from "../LoadingView";
import FailureView from "../FailureView";
import "./index.scss";
import { API_URL } from "../../config";
import { endSession, isSessionRejected } from "../../session";

const apiConstants = {
  initial: "INITIAL",
  inProgress: "IN_PROGRESS",
  success: "SUCCESS",
  failure: "FAILURE",
};

const foodLabelImages = {
  "Non Veg":
    "https://res.cloudinary.com/dlefoxknm/image/upload/v1724783607/Non_Veg_bm5qhj.png",
  Veg: "https://res.cloudinary.com/dlefoxknm/image/upload/v1724783607/Veg_nctzsz.png",
  Egg: "https://res.cloudinary.com/dlefoxknm/image/upload/v1724783607/Egg_Food_xowvjy.png",
};

//formatting the order placed date, falling back to the stored text if it can't be parsed
const formatOrderDate = (orderPlaced) => {
  const date = new Date(orderPlaced);
  if (Number.isNaN(date.getTime())) {
    return orderPlaced;
  }
  return format(date, "LLL dd, yyyy 'at' hh:mm bbb");
};

//orders show this many dishes until "Show all" is pressed
const ITEMS_SHOWN = 3;

//new orders store "Home: 12 Gandhi Street (13.08270, 80.27070)", older ones
//just a place name: split off the tag and drop the map coordinates
const parseLocation = (location) => {
  const text = (location || "")
    .replace(/\s*\(-?\d+(\.\d+)?,\s*-?\d+(\.\d+)?\)\s*$/, "")
    .trim();
  const match = text.match(/^(Home|Office|Others):\s*(.*)$/);
  return match ? { tag: match[1], address: match[2] } : { tag: null, address: text };
};

function OrderHistory() {
  const history = useHistory();
  const [apiStatus, setApiStatus] = useState({
    status: apiConstants.initial,
    data: null,
  });
  //ids of the orders whose full dish list is open
  const [expandedOrders, setExpandedOrders] = useState([]);

  const toggleOrderItems = (orderId) => {
    setExpandedOrders((prev) =>
      prev.includes(orderId)
        ? prev.filter((id) => id !== orderId)
        : [...prev, orderId]
    );
  };

  //function to get the logged-in user's orders from backend
  const getOrderHistory = async () => {
    setApiStatus({
      status: apiConstants.inProgress,
      data: null,
    });

    const jwtToken = Cookies.get("jwt_token");
    const url = `${API_URL}/order-history`;
    const options = {
      method: "GET",
      headers: {
        authorization: `Bearer ${jwtToken}`,
      },
    };

    try {
      const response = await fetch(url, options);
      if (isSessionRejected(response)) {
        endSession(history);
        return;
      }
      if (!response.ok) {
        throw new Error(await response.text());
      }
      const responseData = await response.json();

      const formattedData = responseData.map((order) => ({
        orderId: order.order_id,
        orderPlaced: order.order_placed,
        location: order.location,
        totalAmount: order.total_amount,
        couponCode: order.coupon_code || null,
        discount: order.discount || 0,
        handlingFee: order.handling_fee || 0,
        deliveryFee: order.delivery_fee || 0,
        cartItems: order.cart_items.map((item) => ({
          id: item.id,
          itemName: item.itemName,
          price: item.price,
          foodLabel: item.foodLabel,
          quantity: item.quantity || 1,
          imgUrl: item.imgUrl,
        })),
      }));

      setApiStatus({
        status: apiConstants.success,
        data: formattedData,
      });
    } catch (error) {
      setApiStatus({
        status: apiConstants.failure,
        data: null,
      });
    }
  };

  useEffect(() => {
    getOrderHistory();
    //load once when the page opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const renderNoOrderHistory = () => (
    <div className="no-order-history-container">
      <div className="no-order-history-sub-container">
        <img
          src="https://res.cloudinary.com/dlefoxknm/image/upload/v1723567495/NoOrderHistoryImg_q68gdy.png"
          alt="no order history"
          className="no-order-history-img"
        />
        <Link to="/menu" className="dine-into-menu-link">
          Dive Into Menu
        </Link>
      </div>
    </div>
  );

  const renderOrderCard = (order, index) => {
    const {
      orderId,
      orderPlaced,
      location,
      totalAmount,
      couponCode,
      discount,
      handlingFee,
      deliveryFee,
      cartItems,
    } = order;

    let totalQuantity = 0;
    let itemsTotal = 0;
    cartItems.forEach((item) => {
      totalQuantity += item.quantity;
      itemsTotal += item.price * item.quantity;
    });

    const { tag, address } = parseLocation(location);
    const TagIcon = getTagIcon(tag);
    const isExpanded = expandedOrders.includes(orderId);
    const hiddenCount = cartItems.length - ITEMS_SHOWN;
    const shownItems = isExpanded ? cartItems : cartItems.slice(0, ITEMS_SHOWN);

    return (
      <li
        key={orderId}
        className="order-card reveal"
        style={{ "--reveal-delay": `${Math.min(index, 5) * 0.1}s` }}
      >
        <div className="order-card-header">
          <span className="order-card-icon" aria-hidden="true">
            <TbReceipt />
          </span>
          <div className="order-card-heading">
            <h2 className="order-number">Order #{orderId}</h2>
            <p className="order-date">
              <FiClock aria-hidden="true" /> {formatOrderDate(orderPlaced)}
            </p>
          </div>
          <p className="order-card-amount">&#8377; {totalAmount ?? itemsTotal}</p>
        </div>
        {address && (
          <p className="order-location">
            <TagIcon className="order-location-icon" aria-hidden="true" />
            <span>
              {tag && <strong>{tag}</strong>}
              {tag && " · "}
              {address}
            </span>
          </p>
        )}
        <ul className="order-items" aria-label={`Dishes in order ${orderId}`}>
          {shownItems.map((item) => (
            <li key={item.id} className="order-item">
              {item.imgUrl ? (
                <img src={item.imgUrl} alt="" className="order-item-img" />
              ) : (
                <span className="order-item-img order-item-img-empty">
                  <FiShoppingBag aria-hidden="true" />
                </span>
              )}
              <div className="order-item-text">
                <p className="order-item-name">
                  {foodLabelImages[item.foodLabel] && (
                    <img
                      src={foodLabelImages[item.foodLabel]}
                      alt={item.foodLabel}
                      title={item.foodLabel}
                      className="order-food-label-img"
                    />
                  )}
                  {item.itemName}
                </p>
                <p className="order-item-price">
                  &#8377; {item.price} &times; {item.quantity}
                </p>
              </div>
              <p className="order-item-total">
                &#8377; {item.price * item.quantity}
              </p>
            </li>
          ))}
        </ul>
        {hiddenCount > 0 && (
          <button
            type="button"
            className={`order-items-toggle ${isExpanded ? "expanded" : ""}`}
            onClick={() => toggleOrderItems(orderId)}
            aria-expanded={isExpanded}
          >
            {isExpanded
              ? "Show less"
              : `Show ${hiddenCount} more ${hiddenCount === 1 ? "dish" : "dishes"}`}
            <FiChevronDown aria-hidden="true" />
          </button>
        )}
        <div className="order-card-footer">
          <p>
            {cartItems.length} {cartItems.length === 1 ? "dish" : "dishes"} ·{" "}
            {totalQuantity} {totalQuantity === 1 ? "item" : "items"}
          </p>
          {discount > 0 && (
            <p className="order-coupon">
              {couponCode} · saved &#8377; {discount}
            </p>
          )}
          <p className="order-total">
            Total paid <span>&#8377; {totalAmount ?? itemsTotal}</span>
          </p>
          {/* orders placed since fees were added: how the total adds up */}
          {handlingFee > 0 && (
            <p className="order-bill-line">
              Items &#8377; {itemsTotal}
              {discount > 0 && <> &minus; coupon &#8377; {discount}</>} + handling
              &#8377; {handlingFee} + delivery{" "}
              {deliveryFee > 0 ? <>&#8377; {deliveryFee}</> : "FREE"}
            </p>
          )}
        </div>
      </li>
    );
  };

  const renderSuccessView = () => {
    const { data } = apiStatus;
    if (data.length === 0) {
      return renderNoOrderHistory();
    }
    let totalSpent = 0;
    data.forEach((order) => {
      totalSpent +=
        order.totalAmount ??
        order.cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
    });
    return (
      <>
        <div className="order-history-stats">
          <div className="order-stat">
            <p className="order-stat-value">{data.length}</p>
            <p className="order-stat-label">
              {data.length === 1 ? "Order" : "Orders"}
            </p>
          </div>
          <div className="order-stat">
            <p className="order-stat-value">&#8377; {totalSpent}</p>
            <p className="order-stat-label">Total spent</p>
          </div>
        </div>
        <ul className="order-list">{data.map(renderOrderCard)}</ul>
      </>
    );
  };

  const renderOrderHistory = () => {
    const { status } = apiStatus;
    switch (status) {
      case apiConstants.inProgress:
        return <LoadingView inline message="Fetching your orders" />;
      case apiConstants.success:
        return renderSuccessView();
      case apiConstants.failure:
        return <FailureView inline reload={getOrderHistory} />;
      default:
        return null;
    }
  };

  return (
    <>
      <Header />
      <div className="order-history-main-container">
        <h1>
          Order <span>History</span>
        </h1>
        {renderOrderHistory()}
      </div>
      <Footer />
    </>
  );
}

export default OrderHistory;
