import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useHistory } from "react-router-dom";
import Cookies from "js-cookie";
import { format } from "date-fns";
import {
  FiCheckCircle,
  FiChevronDown,
  FiClock,
  FiShoppingBag,
  FiRotateCcw,
  FiX,
  FiBookOpen,
  FiArrowRight,
} from "react-icons/fi";
import { TbReceipt, TbChefHat, TbMotorbike } from "react-icons/tb";
import { getTagIcon } from "../AddressModal";
import Header from "../Header";
import Footer from "../Footer";
import LoadingView from "../LoadingView";
import FailureView from "../FailureView";
import "./index.scss";
import { API_URL } from "../../config";
import { endSession, isSessionRejected } from "../../session";
import { replaceCart, selectCart } from "../../reducers/cartSlice";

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

//where an order is, going by the time since it was placed. The kitchen has
//no tracking system, so these are the usual times for each stage.
const PREPARING_MINUTES = 15;
const DELIVERED_MINUTES = 40;

export const getOrderStatus = (orderPlaced, now = Date.now()) => {
  const placedAt = new Date(orderPlaced).getTime();
  if (Number.isNaN(placedAt)) return null;
  const minutes = (now - placedAt) / 60000;
  const arrivesAt = new Date(placedAt + DELIVERED_MINUTES * 60000);
  if (minutes >= DELIVERED_MINUTES) {
    return { key: "delivered", label: "Delivered", Icon: FiCheckCircle };
  }
  return {
    key: minutes < PREPARING_MINUTES ? "preparing" : "on-the-way",
    label: minutes < PREPARING_MINUTES ? "Preparing" : "Out for delivery",
    Icon: minutes < PREPARING_MINUTES ? TbChefHat : TbMotorbike,
    arrivesBy: format(arrivesAt, "hh:mm bbb"),
  };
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
  const cart = useSelector(selectCart);
  const dispatch = useDispatch();
  //id of the order whose "Order again" is loading the menu
  const [reorderingId, setReorderingId] = useState(null);
  //why "Order again" couldn't fill the cart: { orderId, text }
  const [reorderError, setReorderError] = useState(null);
  //waiting for the user to replace their cart: { orderId, items, missing }
  const [replaceRequest, setReplaceRequest] = useState(null);
  //the clock the order statuses are worked out from
  const [now, setNow] = useState(() => Date.now());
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

  //fill the cart with a past order's dishes and open it
  //missing: dishes left out because they're off the menu; the cart says so
  const fillCart = (items, missing = []) => {
    dispatch(replaceCart(items));
    setReplaceRequest(null);
    history.push({ pathname: "/cart", state: { skippedDishes: missing } });
  };

  //"Order again": the dishes come from today's menu, so prices are current
  //and dishes no longer on the menu are left out
  const orderAgain = async (order) => {
    setReorderError(null);
    setReorderingId(order.orderId);
    try {
      const response = await fetch(`${API_URL}/menu`, {
        headers: { authorization: `Bearer ${Cookies.get("jwt_token")}` },
      });
      if (isSessionRejected(response)) {
        endSession(history);
        return;
      }
      if (!response.ok) throw new Error();
      const menu = await response.json();
      const items = [];
      const missing = [];
      order.cartItems.forEach((orderItem) => {
        const dish = menu.find(
          (menuItem) => Number(menuItem.item_code) === Number(orderItem.id)
        );
        if (!dish) {
          missing.push(orderItem.itemName);
          return;
        }
        items.push({
          id: dish.item_code,
          itemName: dish.item_name,
          category: dish.category,
          price: dish.price,
          foodLabel: dish.food_label,
          mustTry: dish.must_try,
          imgUrl: dish.img_url,
          quantity: Math.min(Math.max(orderItem.quantity || 1, 1), 50),
        });
      });
      if (items.length === 0) {
        setReorderError({
          orderId: order.orderId,
          text: "These dishes aren't on the menu anymore.",
        });
        return;
      }
      //something is already in the cart: ask before replacing it
      if (cart.length > 0) {
        setReplaceRequest({ orderId: order.orderId, items, missing });
        return;
      }
      fillCart(items, missing);
    } catch (error) {
      setReorderError({
        orderId: order.orderId,
        text: "Couldn't load the menu. Please try again.",
      });
    } finally {
      setReorderingId(null);
    }
  };

  //while any order is still on its way, move the statuses along every 30s
  const hasActiveOrder =
    apiStatus.status === apiConstants.success &&
    apiStatus.data.some((order) => {
      const status = getOrderStatus(order.orderPlaced, now);
      return status !== null && status.key !== "delivered";
    });
  useEffect(() => {
    if (!hasActiveOrder) return undefined;
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, [hasActiveOrder]);

  //Esc closes the "replace your cart?" popup
  useEffect(() => {
    if (!replaceRequest) return undefined;
    const closeOnEscape = (event) =>
      event.key === "Escape" && setReplaceRequest(null);
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [replaceRequest]);

  const renderReplaceCartPopup = () => {
    if (!replaceRequest) return null;
    const { orderId, items, missing } = replaceRequest;
    const cartQuantity = cart.reduce((sum, item) => sum + item.quantity, 0);
    return (
      <div
        className="reorder-popup-backdrop"
        onClick={(event) =>
          event.target === event.currentTarget && setReplaceRequest(null)
        }
      >
        <div
          className="reorder-popup"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="reorder-popup-title"
          aria-describedby="reorder-popup-text"
        >
          <button
            type="button"
            className="reorder-popup-close"
            onClick={() => setReplaceRequest(null)}
            aria-label="Close"
          >
            <FiX />
          </button>
          <span className="reorder-popup-icon" aria-hidden="true">
            <FiShoppingBag />
          </span>
          <h2 id="reorder-popup-title">Replace your cart?</h2>
          <p id="reorder-popup-text">
            Your cart already has {cart.length}{" "}
            {cart.length === 1 ? "dish" : "dishes"} ({cartQuantity}{" "}
            {cartQuantity === 1 ? "item" : "items"}). To order #{orderId} again,
            we'll remove them and add this order's dishes instead.
          </p>
          <ul className="reorder-popup-list">
            {items.map((item) => (
              <li key={item.id}>
                <span>
                  {item.itemName} &times; {item.quantity}
                </span>
                <span>&#8377; {item.price * item.quantity}</span>
              </li>
            ))}
          </ul>
          {missing.length > 0 && (
            <p className="reorder-popup-missing">
              Not on the menu anymore, so left out: {missing.join(", ")}
            </p>
          )}
          <div className="reorder-popup-buttons">
            <button
              type="button"
              className="reorder-keep"
              onClick={() => setReplaceRequest(null)}
            >
              Keep my cart
            </button>
            <button
              type="button"
              className="reorder-replace"
              onClick={() => fillCart(items, missing)}
            >
              Replace cart
            </button>
          </div>
        </div>
      </div>
    );
  };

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
    const status = getOrderStatus(orderPlaced, now);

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
            {status && (
              <p className={`order-status order-status-${status.key}`}>
                <status.Icon aria-hidden="true" />
                {status.label}
                {status.arrivesBy && (
                  <span className="order-status-eta">
                    · arriving by {status.arrivesBy}
                  </span>
                )}
              </p>
            )}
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
        <div className="order-again-row">
          {reorderError && reorderError.orderId === orderId && (
            <p className="order-again-error" role="alert">
              {reorderError.text}
            </p>
          )}
          <button
            type="button"
            className="order-again-button"
            onClick={() => orderAgain(order)}
            disabled={reorderingId !== null}
          >
            <FiRotateCcw aria-hidden="true" />
            {reorderingId === orderId ? "Adding..." : "Order again"}
          </button>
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
        <div className="order-history-top">
          <p>Your past orders, newest first.</p>
          <Link to="/menu" className="order-history-menu-link">
            <FiBookOpen aria-hidden="true" /> Go to menu
            <FiArrowRight className="order-history-menu-arrow" aria-hidden="true" />
          </Link>
        </div>
        {renderOrderHistory()}
      </div>
      {renderReplaceCartPopup()}
      <Footer />
    </>
  );
}

export default OrderHistory;
