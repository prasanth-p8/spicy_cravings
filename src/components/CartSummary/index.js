import { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import Cookies from "js-cookie";
import { clearCart, selectCart } from "../../reducers/cartSlice";
import {
  formatDeliveryAddress,
  openAddressModal,
  selectDeliveryAddress,
} from "../../reducers/addressSlice";
import { getTagIcon } from "../AddressModal";
import {
  FiX,
  FiCheckCircle,
  FiChevronRight,
  FiChevronDown,
} from "react-icons/fi";
import {
  TbShoppingCartShare,
  TbReceipt,
  TbMapPinPlus,
  TbDiscount,
  TbChecklist,
  TbRosetteDiscount,
} from "react-icons/tb";
import "./index.scss";
import { API_URL } from "../../config";
import { readServerError } from "../../serverError";

/* coupons come from the server (GET /coupons?item_total=...), each with its
   saving ("discount") and the reason it can't be used ("problem") worked out
   for the cart's item total, so the cart never does its own coupon sums */

//handling and delivery charges; replaced by the server's values (GET /fees)
//when they load. Delivery is free when the item total is above freeDeliveryAbove.
const defaultFees = { handlingFee: 20, deliveryFee: 30, freeDeliveryAbove: 149 };

//big text on the coupon's ticket, eg: "50% OFF" or "₹200 OFF"
const getCouponBadge = (coupon) =>
  coupon.type === "percent" ? `${coupon.value}% OFF` : `₹${coupon.value} OFF`;

function CartSummary({ showOrderResponse }) {
  const [couponStatus, setCouponStatus] = useState(true);
  const [couponCode, setCouponCode] = useState("");
  //coupons offered to this user, and whether they loaded ("loading", "ready", "error")
  const [coupons, setCoupons] = useState([]);
  const [couponsStatus, setCouponsStatus] = useState("loading");
  const [appliedCode, setAppliedCode] = useState(null);
  //the reason shown under the coupon field when a code can't be used
  const [couponMessage, setCouponMessage] = useState("");
  const [showCoupons, setShowCoupons] = useState(false);
  const [fees, setFees] = useState(defaultFees);
  //the bill breakdown under "To pay" is open
  const [showBill, setShowBill] = useState(false);
  const [orderConformation, setOrderConformation] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [orderError, setOrderError] = useState("");
  const cart = useSelector(selectCart);
  const deliveryAddress = useSelector(selectDeliveryAddress);
  const dispatch = useDispatch();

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

  //the item total the coupon list was worked out for
  const [couponsTotal, setCouponsTotal] = useState(null);

  //quiet: refresh the sums without showing "loading" (the cart changed)
  const loadCoupons = useCallback(async (itemTotal, quiet = false) => {
    if (!quiet) setCouponsStatus("loading");
    try {
      const response = await fetch(
        `${API_URL}/coupons?item_total=${itemTotal}`,
        { headers: { authorization: `Bearer ${Cookies.get("jwt_token")}` } }
      );
      if (!response.ok) throw new Error(await response.text());
      setCoupons(await response.json());
      setCouponsTotal(itemTotal);
      setCouponsStatus("ready");
    } catch (error) {
      setCouponsStatus("error");
    }
  }, []);

  //load once, then again shortly after each change to the cart
  const couponsRequested = useRef(false);
  useEffect(() => {
    if (!couponsRequested.current) {
      couponsRequested.current = true;
      loadCoupons(totalCartPrice);
      return undefined;
    }
    const timer = setTimeout(() => loadCoupons(totalCartPrice, true), 250);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reload when the total changes
  }, [totalCartPrice, loadCoupons]);

  //the coupon sums match the cart as it is now
  const couponsFresh = couponsTotal === totalCartPrice;

  const loadFees = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/fees`);
      if (response.ok) setFees({ ...defaultFees, ...(await response.json()) });
    } catch (error) {
      //keep the default fees
    }
  }, []);

  useEffect(() => {
    loadFees();
  }, [loadFees]);

  const appliedCoupon =
    coupons.find((coupon) => coupon.code === appliedCode) || null;
  //judged once the sums are up to date with the cart
  const appliedProblem =
    appliedCoupon && couponsFresh ? appliedCoupon.problem : null;
  const discount =
    appliedCoupon && !appliedProblem ? appliedCoupon.discount || 0 : 0;
  //the total can be trusted: no coupon, or its sums are current
  const billReady = !appliedCoupon || couponsFresh;
  const handlingFee = fees.handlingFee;
  const freeDelivery = totalCartPrice > fees.freeDeliveryAbove;
  const deliveryFee = freeDelivery ? 0 : fees.deliveryFee;
  const amountToPay = totalCartPrice - discount + handlingFee + deliveryFee;

  //item price, coupon, fees and the total, line by line
  const renderBillDetails = (className = "") => (
    <dl className={`bill-details ${className}`}>
      <div className="bill-row">
        <dt>Item total</dt>
        <dd>&#8377; {totalCartPrice}</dd>
      </div>
      {discount > 0 && (
        <div className="bill-row bill-row-discount">
          <dt>Coupon discount ({appliedCoupon.code})</dt>
          <dd>&minus; &#8377; {discount}</dd>
        </div>
      )}
      <div className="bill-row">
        <dt>Handling fee</dt>
        <dd>&#8377; {handlingFee}</dd>
      </div>
      <div className="bill-row">
        <dt>
          Delivery fee
          {!freeDelivery && (
            <span className="bill-hint">
              Add &#8377; {fees.freeDeliveryAbove + 1 - totalCartPrice} more
              for free delivery
            </span>
          )}
        </dt>
        <dd>
          {freeDelivery ? (
            <>
              <s className="bill-free-before">&#8377; {fees.deliveryFee}</s>
              <span className="bill-free">FREE</span>
            </>
          ) : (
            <>&#8377; {deliveryFee}</>
          )}
        </dd>
      </div>
      <div className="bill-row bill-row-total">
        <dt>Total to pay</dt>
        <dd>&#8377; {amountToPay}</dd>
      </div>
    </dl>
  );

  //the cart changed and the applied coupon no longer fits: take it off and say why
  useEffect(() => {
    if (appliedCoupon && appliedProblem) {
      setAppliedCode(null);
      setCouponStatus(false);
      setCouponMessage(`${appliedCoupon.code} was removed. ${appliedProblem}.`);
    }
  }, [appliedCoupon, appliedProblem]);

  const applyCoupon = (coupon) => {
    const { problem } = coupon;
    if (problem) {
      setCouponStatus(false);
      setCouponMessage(`${problem}.`);
      return false;
    }
    setAppliedCode(coupon.code);
    setCouponCode("");
    setCouponStatus(true);
    setCouponMessage("");
    setShowCoupons(false);
    return true;
  };

  //a typed code: check it against the coupons on offer
  const checkCouponStatus = () => {
    const code = couponCode.trim().toUpperCase();
    if (code === "") return;
    if (couponsStatus !== "ready") {
      setCouponStatus(false);
      setCouponMessage("Couldn't check coupons right now. Please try again.");
      loadCoupons(totalCartPrice);
      return;
    }
    const coupon = coupons.find((each) => each.code === code);
    if (!coupon) {
      setCouponStatus(false);
      setCouponMessage("Invalid coupon. Please check the code and try again.");
      return;
    }
    applyCoupon(coupon);
  };

  const removeCoupon = () => {
    setAppliedCode(null);
    setCouponStatus(true);
    setCouponMessage("");
  };

  //typing a new code clears the "invalid" message
  const changeCouponCode = (event) => {
    setCouponCode(event.target.value);
    setCouponStatus(true);
    setCouponMessage("");
  };

  //Esc closes the coupon list
  useEffect(() => {
    if (!showCoupons) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setShowCoupons(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [showCoupons]);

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
      dispatch(openAddressModal());
      return;
    }
    setPlacingOrder(true);
    setOrderError("");

    const jwtToken = Cookies.get("jwt_token");
    const url = `${API_URL}/cart`;
    const orderDetails = {
      items: cart.length,
      total_price_amount: amountToPay,
      //the server refuses the order if its bill comes to a different amount
      expected_total: amountToPay,
      coupon_code: appliedCoupon ? appliedCoupon.code : null,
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
      if (response.status === 400 || response.status === 409) {
        //eg: the coupon can't be used, or the bill changed; the server says why
        setOrderError(await readServerError(response));
        loadCoupons(totalCartPrice, true);
        loadFees();
        return;
      }
      if (!response.ok) {
        throw new Error(await response.text());
      }
      const { order_id } = await response.json();

      const orderPlacedSound = new Audio("/Assets/Audio/order-confirmed.mp3");
      orderPlacedSound.play();
      setOrderConformation(false);
      showOrderResponse(order_id);
      dispatch(clearCart());
      setAppliedCode(null);
      //a once-per-user coupon is used up now
      loadCoupons(0, true);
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
          {appliedCoupon && discount > 0 ? (
            <div className="coupon-applied" role="status">
              <FiCheckCircle className="coupon-applied-icon" aria-hidden="true" />
              <div className="coupon-applied-text">
                <p className="coupon-applied-code">{appliedCoupon.code} applied</p>
                <p className="coupon-applied-saving">
                  You save &#8377; {discount} on this order
                </p>
              </div>
              <button
                type="button"
                className="coupon-applied-remove"
                onClick={removeCoupon}
              >
                Remove
              </button>
            </div>
          ) : (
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
          )}
          {!couponStatus && couponMessage && (
            <p className="coupon-status" role="alert">
              {couponMessage}
            </p>
          )}
          <button
            type="button"
            className="view-coupons-button"
            onClick={() => setShowCoupons(true)}
            aria-haspopup="dialog"
          >
            <TbRosetteDiscount aria-hidden="true" />
            <span>View coupons</span>
            {couponsStatus === "ready" && (
              <span className="view-coupons-count">
                {
                  coupons.filter((coupon) => !coupon.problem).length
                }{" "}
                available
              </span>
            )}
            <FiChevronRight className="view-coupons-arrow" aria-hidden="true" />
          </button>
        </div>
        <button
          type="button"
          className={`summary-total ${showBill ? "open" : ""}`}
          onClick={() => setShowBill(!showBill)}
          aria-expanded={showBill}
          aria-controls="bill-details"
        >
          <span className="summary-total-label">
            To pay
            <span className="summary-total-toggle">
              {showBill ? "Hide bill details" : "View bill details"}
              <FiChevronDown aria-hidden="true" />
            </span>
          </span>
          <span className="summary-total-amount">&#8377; {amountToPay}</span>
        </button>
        {showBill && (
          <div id="bill-details" className="summary-bill">
            {renderBillDetails()}
          </div>
        )}
        {showCoupons && (
          <div
            className="coupon-sheet-backdrop"
            onClick={(event) =>
              event.target === event.currentTarget && setShowCoupons(false)
            }
          >
            <div
              className="coupon-sheet"
              role="dialog"
              aria-modal="true"
              aria-labelledby="coupon-sheet-title"
            >
              <div className="coupon-sheet-header">
                <h2 id="coupon-sheet-title">
                  <TbRosetteDiscount aria-hidden="true" /> Coupons for you
                </h2>
                <button
                  type="button"
                  className="coupon-sheet-close"
                  onClick={() => setShowCoupons(false)}
                  aria-label="Close coupons"
                >
                  <FiX />
                </button>
              </div>
              <p className="coupon-sheet-subtitle">
                Your item total is &#8377; {totalCartPrice}. One coupon per order.
              </p>
              {couponsStatus === "loading" && (
                <p className="coupon-sheet-note">Loading coupons...</p>
              )}
              {couponsStatus === "error" && (
                <p className="coupon-sheet-note">
                  Couldn't load coupons.{" "}
                  <button type="button" onClick={() => loadCoupons(totalCartPrice)}>
                    Try again
                  </button>
                </p>
              )}
              {couponsStatus === "ready" && (
                <ul className="coupon-list">
                  {coupons.map((coupon) => {
                    const { problem } = coupon;
                    const saving = coupon.discount || 0;
                    const isApplied = appliedCode === coupon.code;
                    return (
                      <li
                        key={coupon.code}
                        className={`coupon-ticket ${
                          problem ? "coupon-ticket-locked" : ""
                        } ${isApplied ? "coupon-ticket-applied" : ""}`}
                      >
                        <div className="coupon-ticket-badge">
                          <span>{getCouponBadge(coupon)}</span>
                        </div>
                        <div className="coupon-ticket-body">
                          <div className="coupon-ticket-top">
                            <span className="coupon-ticket-code">
                              {coupon.code}
                            </span>
                            {isApplied ? (
                              <span className="coupon-ticket-applied-label">
                                <FiCheckCircle aria-hidden="true" /> Applied
                              </span>
                            ) : (
                              <button
                                type="button"
                                className="coupon-ticket-apply"
                                onClick={() => applyCoupon(coupon)}
                                disabled={Boolean(problem)}
                                aria-label={`Apply ${coupon.code}`}
                              >
                                Apply
                              </button>
                            )}
                          </div>
                          <p className="coupon-ticket-title">{coupon.title}</p>
                          <p className="coupon-ticket-description">
                            {coupon.description}
                          </p>
                          <p
                            className={`coupon-ticket-result ${
                              problem ? "locked" : ""
                            }`}
                          >
                            {problem
                              ? problem
                              : `You save ₹${saving} on this order`}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        )}
        <button
          type="button"
          className="summary-address"
          onClick={() => dispatch(openAddressModal())}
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
          <span className="place-order-amount">&#8377; {amountToPay}</span>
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
                  &#8377; {amountToPay}
                </p>
              </div>
              {renderBillDetails("order-confirm-bill")}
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
                  onClick={() => dispatch(openAddressModal())}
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
                  disabled={placingOrder || !billReady}
                >
                  {placingOrder ? (
                    "Placing order..."
                  ) : !billReady ? (
                    "Updating bill..."
                  ) : (
                    <>
                      Confirm order
                      <span className="conform-button-amount">
                        &#8377; {amountToPay}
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
