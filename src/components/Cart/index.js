import { useContext, useEffect, useState } from "react";
import CartContext from "../CartContext";
import { Link, useLocation } from "react-router-dom";
import CartSummary from "../CartSummary";
import Header from "../Header";
import Footer from "../Footer";
import { FaHeart } from "react-icons/fa";
import {
  FiMinus,
  FiPlus,
  FiTrash2,
  FiX,
  FiCalendar,
  FiClock,
  FiPlusCircle,
  FiChevronRight,
} from "react-icons/fi";
import { MdOutlineRemoveShoppingCart } from "react-icons/md";
import { IoClose } from "react-icons/io5";
import { IoIosArrowBack } from "react-icons/io";
import { format } from "date-fns";
import "./index.scss";

function Cart() {
  const { cart, setCart } = useContext(CartContext);
  const [orderResponse, setOrderResponse] = useState(false);
  //"Order again" left out dishes that are off the menu now
  const location = useLocation();
  const skippedDishes =
    (location.state && location.state.skippedDishes) || [];
  const [showSkipped, setShowSkipped] = useState(true);

  const orderPlacedAt = new Date();

  //date and time formatting using date-fns package
  const formatDate = format(orderPlacedAt, "LLL dd, yyyy");
  const formatTime = format(orderPlacedAt, "hh:mm bbb");

  //getting user_details from localStorage to display username
  const { username } = JSON.parse(localStorage.getItem("user_details"));

  //order number returned by the backend for the order just placed
  const [orderNumber, setOrderNumber] = useState(null);

  //remove all items in the cart
  const removeAllCartItems = () => {
    setCart([]);
  };

  //selected item is removed from the cart
  const removeTheCartItem = (id) => {
    setCart((prevCart) => prevCart.filter((item) => item.id !== id));
  };

  //increase quantity of a particular item selected in the cart
  const increaseQuantityCart = (id) => {
    setCart((prevCart) =>
      prevCart.map((item) =>
        item.id === id ? { ...item, quantity: item.quantity + 1 } : item
      )
    );
  };

  //decrease quantity of a particular item selected in the cart
  const decreaseQuantityCart = (id) => {
    const findItemQuantity = cart.find((item) => item.id === id);
    console.log(findItemQuantity);
    if (findItemQuantity.quantity > 1) {
      setCart((prevCart) =>
        prevCart.map((item) =>
          item.id === id ? { ...item, quantity: item.quantity - 1 } : item
        )
      );
    } else {
      setCart((prevCart) => prevCart.filter((item) => item.id !== id));
    }
  };

  //opening the thank you popup card with the placed order number
  const showOrderResponse = (orderId) => {
    setOrderNumber(orderId);
    setOrderResponse(true);
  };

  //closing the thank you popup card
  const closeOrderResponse = () => {
    setOrderResponse(false);
  };

  //Esc closes the thank you popup
  useEffect(() => {
    if (!orderResponse) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setOrderResponse(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [orderResponse]);

  return (
    <>
      <Header />
      <div className="cart-main-container">
        <h1>
          Your <span>Cart</span>
        </h1>
        {showSkipped && skippedDishes.length > 0 && cart.length !== 0 && (
          <p className="cart-skipped-note" role="status">
            <span>
              Not on the menu anymore, so left out:{" "}
              <strong>{skippedDishes.join(", ")}</strong>
            </span>
            <button
              type="button"
              onClick={() => setShowSkipped(false)}
              aria-label="Dismiss"
            >
              <FiX />
            </button>
          </p>
        )}
        {cart.length !== 0 && (
          <div className="cart-header-container">
            <Link to="/menu" className="back-to-menu-link">
              <IoIosArrowBack size={25} />
              <p>Back to Menu</p>
            </Link>
            <button
              className="button remove-all-cart-item-button"
              onClick={removeAllCartItems}
            >
              <p>Remove All</p>
              <MdOutlineRemoveShoppingCart size={25} />
            </button>
          </div>
        )}
        {cart.length !== 0 ? (
          <>
            <ul className="cart-item-list" aria-label="Dishes in your cart">
              {cart.map((item, index) => {
                const {
                  id,
                  itemName,
                  price,
                  foodLabel,
                  mustTry,
                  imgUrl,
                  quantity,
                } = item;

                let foodLabelImg;
                switch (foodLabel) {
                  case "Non Veg":
                    foodLabelImg =
                      "https://res.cloudinary.com/dlefoxknm/image/upload/v1724783607/Non_Veg_bm5qhj.png";
                    break;
                  case "Veg":
                    foodLabelImg =
                      "https://res.cloudinary.com/dlefoxknm/image/upload/v1724783607/Veg_nctzsz.png";
                    break;
                  case "Egg":
                    foodLabelImg =
                      "https://res.cloudinary.com/dlefoxknm/image/upload/v1724783607/Egg_Food_xowvjy.png";
                    break;
                  default:
                    return null;
                }

                return (
                  <li
                    key={id}
                    className="cart-row reveal"
                    style={{ "--reveal-delay": `${Math.min(index, 6) * 0.08}s` }}
                  >
                    <div className="cart-row-thumb">
                      <img src={imgUrl} alt="" className="cart-row-img" />
                      <img
                        src={foodLabelImg}
                        alt={foodLabel}
                        title={foodLabel}
                        className="cart-row-label"
                      />
                    </div>
                    <div className="cart-row-info">
                      <p className="cart-row-name">{itemName}</p>
                      <p className="cart-row-price">
                        &#8377; {price} <span>each</span>
                      </p>
                      {mustTry === "Yes" && (
                        <span className="cart-row-bestseller">
                          <FaHeart aria-hidden="true" /> Bestseller
                        </span>
                      )}
                    </div>
                    <div
                      className="cart-row-qty"
                      role="group"
                      aria-label={`Quantity of ${itemName}`}
                    >
                      {/* at 1, minus removes the dish, so it shows a bin */}
                      <button
                        type="button"
                        className={`cart-qty-button ${
                          quantity === 1 ? "cart-qty-remove" : ""
                        }`}
                        onClick={() => decreaseQuantityCart(id)}
                        aria-label={
                          quantity === 1
                            ? `Remove ${itemName}`
                            : `Decrease ${itemName}`
                        }
                      >
                        {quantity === 1 ? <FiTrash2 /> : <FiMinus />}
                      </button>
                      <span key={quantity} className="cart-qty-value">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        className="cart-qty-button"
                        onClick={() => increaseQuantityCart(id)}
                        aria-label={`Increase ${itemName}`}
                      >
                        <FiPlus />
                      </button>
                    </div>
                    <p className="cart-row-subtotal">
                      &#8377; {price * quantity}
                    </p>
                    <button
                      type="button"
                      className="cart-row-remove"
                      onClick={() => removeTheCartItem(id)}
                      aria-label={`Remove ${itemName} from cart`}
                      title="Remove"
                    >
                      <FiX />
                    </button>
                  </li>
                );
              })}
            </ul>
            <Link to="/menu" className="cart-add-more">
              <span className="cart-add-more-icon" aria-hidden="true">
                <FiPlusCircle />
              </span>
              <span className="cart-add-more-text">
                <span className="cart-add-more-title">Add more items</span>
                <span className="cart-add-more-subtitle">
                  Hungry for more? Pick something from the menu
                </span>
              </span>
              <FiChevronRight className="cart-add-more-arrow" aria-hidden="true" />
            </Link>
            <CartSummary showOrderResponse={showOrderResponse} />
          </>
        ) : (
          <div className="empty-cart-view">
            <img
              src="https://res.cloudinary.com/dlefoxknm/image/upload/v1723480954/Cart_Empty_yr0o9f.jpg"
              alt="empty cart"
              className="empty-cart-img"
            />
            <Link to="menu">
              <button className="button empty-cart-button">Explore Menu</button>
            </Link>
            {orderResponse && (
              <div
                className="order-response-container"
                onClick={(event) =>
                  event.target === event.currentTarget && closeOrderResponse()
                }
              >
                <div
                  className="order-response-sub-container"
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="order-thanks-title"
                >
                  <div className="order-response-top-container">
                    <button
                      type="button"
                      className="order-res-close-button"
                      onClick={closeOrderResponse}
                      aria-label="Close"
                    >
                      <IoClose />
                    </button>
                    <p className="restaurant-heading">Spicy Cravings</p>
                    <div className="order-response-bg-img-container">
                      <img
                        src="https://res.cloudinary.com/dlefoxknm/image/upload/v1724781385/checked_lhp1dp.png"
                        alt=""
                        className="thank-you-tick-img"
                      />
                    </div>
                    <p className="order-placed-label">Order placed</p>
                  </div>
                  <div className="order-response-bottom-container">
                    <p className="order-number">Order No. #{orderNumber}</p>
                    <p className="thank-you-username">
                      Thank you, {username[0].toUpperCase() + username.slice(1)}
                      !
                    </p>
                    <h1 id="order-thanks-title" className="thanks-for-your-order">
                      Your order is on its way to the kitchen
                    </h1>
                    <div className="order-res-date-time-container">
                      <div className="date-time-box">
                        <FiCalendar aria-hidden="true" />
                        <div>
                          <p className="date-time-title">Date</p>
                          <p className="date-time-values">{formatDate}</p>
                        </div>
                      </div>
                      <div className="date-time-box">
                        <FiClock aria-hidden="true" />
                        <div>
                          <p className="date-time-title">Time</p>
                          <p className="date-time-values">{formatTime}</p>
                        </div>
                      </div>
                    </div>
                    <p className="order-res-description">
                      We hope you enjoy our delicious food and have a wonderful
                      dining experience.
                    </p>
                    <div className="order-res-actions">
                      <Link to="/order-history" className="order-res-secondary">
                        View my orders
                      </Link>
                      <Link to="/menu" className="order-res-primary">
                        Back to menu
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      <Footer />
    </>
  );
}

export default Cart;
