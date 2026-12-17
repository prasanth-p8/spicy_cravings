import { useContext, useEffect, useState } from "react";
import Cookies from "js-cookie";
import CartContext, { formatDeliveryAddress } from "../CartContext";
import { getTagIcon } from "../AddressModal";
import { FiX } from "react-icons/fi";
import {
  TbShoppingCartShare,
  TbReceipt,
  TbMapPinPlus,
  TbDiscount,
  TbChecklist,
} from "react-icons/tb";
import "./index.scss";
import { API_URL } from "../../config";

function CartSummary({ showOrderResponse }) {
  const [couponStatus, setCouponStatus] = useState(true);
  const [couponCode, setCouponCode] = useState("");
  const [orderConformation, setOrderConformation] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [orderError, setOrderError] = useState("");
  const { cart, setCart, deliveryAddress, openAddressModal } =
    useContext(CartContext);

  //a newly chosen address clears the "add an address" message
  useEffect(() => {
    setOrderError("");
  }, [deliveryAddress]);

  //total price of the cart is calculated using forEach
  let totalCartPrice = 0;
  cart.forEach((item) => {
    totalCartPrice += item.price * item.quantity;
  });

  //total quantities of items in the cart is calculated using forEach
  let totalCartQuantities = 0;
  cart.forEach((item) => {
    totalCartQuantities += item.quantity;
  });

  //checking applied coupon is valid or not (no coupons are live yet, so
  //any code entered is reported as invalid)
  const checkCouponStatus = () => {
    if (couponCode.trim() === "") return;
    setCouponStatus(false);
  };

  //typing a new code clears the "invalid" message
  const changeCouponCode = (event) => {
    setCouponCode(event.target.value);
    setCouponStatus(true);
  };

  //placing and canceling order conformation popup button toggle
  const toggleOrderConformation = () => {
    setOrderError("");
    setOrderConformation(!orderConformation);
  };

  //Esc closes the confirmation popup (not while the order is being placed)
  useEffect(() => {
    if (!orderConformation) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape" && !placingOrder) {
        setOrderError("");
        setOrderConformation(false);
      }
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [orderConformation, placingOrder]);

  //final conformation: save the order in the backend, then show the thank you popup
  const placeTheOrder = async () => {
    if (!deliveryAddress) {
      setOrderError("Please add a delivery address first.");
      openAddressModal();
      return;
    }
    setPlacingOrder(true);
    setOrderError("");

    const jwtToken = Cookies.get("jwt_token");
    const url = `${API_URL}/cart`;
    const orderDetails = {
      items: cart.length,
      total_price_amount: totalCartPrice,
      cart_items: cart.map((item) => ({
        id: item.id,
        itemName: item.itemName,
        category: item.category,
        price: item.price,
        foodLabel: item.foodLabel,
        quantity: item.quantity,
        imgUrl: item.imgUrl,
      })),
      customer_location: formatDeliveryAddress(deliveryAddress),
    };
    const options = {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        authorization: `Bearer ${jwtToken}`,
      },
      body: JSON.stringify(orderDetails),
    };

    try {
      const response = await fetch(url, options);
      if (!response.ok) {
        throw new Error(await response.text());
      }
      const { order_id } = await response.json();

      const orderPlacedSound = new Audio("/Assets/Audio/order-confirmed.mp3");
      orderPlacedSound.play();
      setOrderConformation(false);
      showOrderResponse(order_id);
      setCart([]);
    } catch (error) {
      setOrderError("Could not place your order. Please try again.");
    } finally {
      setPlacingOrder(false);
    }
  };

  return (
    <div className="cart-summary-container">
      <div className="cart-summary-detail-container">
        <div className="summary-header">
          <h2 className="summary-title">
            <TbReceipt className="summary-title-icon" /> Order Summary
          </h2>
          <span className="summary-count">
            {totalCartQuantities} {totalCartQuantities === 1 ? "item" : "items"}
          </span>
        </div>
        <dl className="summary-rows">
          <div className="summary-row">
            <dt>Dishes</dt>
            <dd>{cart.length}</dd>
          </div>
          <div className="summary-row">
            <dt>Total quantity</dt>
            <dd>{totalCartQuantities}</dd>
          </div>
          <div className="summary-row">
            <dt>Item total</dt>
            <dd>&#8377; {totalCartPrice}</dd>
          </div>
        </dl>
        <div className="coupon-code-container">
          <div
            className={`coupon-code-field ${
              couponStatus ? "" : "coupon-invalid"
            }`}
          >
            <TbDiscount className="coupon-icon" aria-hidden="true" />
            <input
              type="text"
              placeholder="Coupon code"
              aria-label="Coupon code"
              className="coupon-code-input"
              value={couponCode}
              onChange={changeCouponCode}
              onKeyDown={(event) => event.key === "Enter" && checkCouponStatus()}
            />
            <button
              type="button"
              className="apply-coupon-button"
              onClick={checkCouponStatus}
              disabled={couponCode.trim() === ""}
            >
              Apply
            </button>
          </div>
          {!couponStatus && (
            <p className="coupon-status" role="alert">
              Invalid coupon. Please check the code and try again.
            </p>
          )}
        </div>
        <div className="summary-total">
          <span>To pay</span>
          <span className="summary-total-amount">&#8377; {totalCartPrice}</span>
        </div>
        <button
          type="button"
          className="summary-address"
          onClick={() => openAddressModal()}
        >
          {deliveryAddress ? (
            (() => {
              const TagIcon = getTagIcon(deliveryAddress.tag);
              return (
                <>
                  <TagIcon className="summary-address-icon" />
                  <span className="summary-address-text">
                    <span className="summary-address-tag">
                      Deliver to {deliveryAddress.tag}
                    </span>
                    <span className="summary-address-line">
                      {deliveryAddress.address}
                    </span>
                  </span>
                  <span className="summary-address-change">Change</span>
                </>
              );
            })()
          ) : (
            <>
              <TbMapPinPlus className="summary-address-icon" />
              <span className="summary-address-text">
                <span className="summary-address-tag">
                  Add a delivery address
                </span>
              </span>
              <span className="summary-address-change">Add</span>
            </>
          )}
        </button>
        <button
          type="button"
          className="place-order-button"
          onClick={toggleOrderConformation}
        >
          <TbShoppingCartShare size={24} />
          <span>Place Order</span>
          <span className="place-order-amount">&#8377; {totalCartPrice}</span>
        </button>
        {orderConformation && (
          <div
            className="cart-order-conformation-container"
            onClick={(event) =>
              event.target === event.currentTarget &&
              !placingOrder &&
              toggleOrderConformation()
            }
          >
            <div
              className="order-conformation-container"
              role="dialog"
              aria-modal="true"
              aria-labelledby="order-confirmation-title"
            >
              <button
                type="button"
                className="order-confirm-close"
                onClick={toggleOrderConformation}
                disabled={placingOrder}
                aria-label="Close"
              >
                <FiX />
              </button>
              <div className="order-confirm-header">
                <span className="order-confirm-badge" aria-hidden="true">
                  <TbChecklist />
                </span>
                <h1
                  id="order-confirmation-title"
                  className="order-conformation-heading"
                >
                  Confirm your order
                </h1>
                <p className="order-confirm-subtitle">
                  Check your dishes and delivery address before placing it.
                </p>
              </div>
              <ul className="order-confirm-items">
                {cart.map((item) => {
                  const { id, itemName, price, foodLabel, quantity } = item;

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
                    <li key={id} className="order-confirm-item">
                      <img
                        src={foodLabelImg}
                        alt={foodLabel}
                        className="food-label-img-cart"
                      />
                      <div className="order-confirm-item-text">
                        <p className="order-confirm-item-name">{itemName}</p>
                        <p className="order-confirm-item-price">
                          &#8377; {price} &times; {quantity}
                        </p>
                      </div>
                      <p className="order-confirm-item-total">
                        &#8377; {price * quantity}
                      </p>
                    </li>
                  );
                })}
              </ul>
              <div className="order-confirm-total">
                <div>
                  <p className="order-confirm-total-label">To pay</p>
                  <p className="order-confirm-total-meta">
                    {cart.length} {cart.length === 1 ? "dish" : "dishes"} ·{" "}
                    {totalCartQuantities}{" "}
                    {totalCartQuantities === 1 ? "item" : "items"}
                  </p>
                </div>
                <p className="order-confirm-total-amount">
                  &#8377; {totalCartPrice}
                </p>
              </div>
              <div className="order-delivery-address">
                {deliveryAddress ? (
                  <>
                    {(() => {
                      const TagIcon = getTagIcon(deliveryAddress.tag);
                      return <TagIcon className="order-delivery-icon" />;
                    })()}
                    <div className="order-delivery-text">
                      <p className="order-delivery-tag">
                        Deliver to {deliveryAddress.tag}
                      </p>
                      <p className="order-delivery-line">
                        {deliveryAddress.address}
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                    <TbMapPinPlus className="order-delivery-icon" />
                    <p className="order-delivery-line">
                      No delivery address added yet.
                    </p>
                  </>
                )}
                <button
                  type="button"
                  className="order-delivery-change"
                  onClick={() => openAddressModal()}
                >
                  {deliveryAddress ? "Change" : "Add address"}
                </button>
              </div>
              {orderError && (
                <p className="order-error" role="alert">
                  {orderError}
                </p>
              )}
              <div className="cart-order-conformation-buttons">
                <button
                  type="button"
                  className="cancel-button"
                  onClick={toggleOrderConformation}
                  disabled={placingOrder}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="conform-button"
                  onClick={placeTheOrder}
                  disabled={placingOrder}
                >
                  {placingOrder ? (
                    "Placing order..."
                  ) : (
                    <>
                      Confirm order
                      <span className="conform-button-amount">
                        &#8377; {totalCartPrice}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default CartSummary;
