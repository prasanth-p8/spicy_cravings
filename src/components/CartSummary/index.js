import { useContext, useState } from "react";
import Cookies from "js-cookie";
import CartContext from "../CartContext";
import { FaArrowAltCircleRight } from "react-icons/fa";
import { TbShoppingCartShare } from "react-icons/tb";
import "./index.scss";
import { API_URL } from "../../config";

function CartSummary({ showOrderResponse }) {
  const [coupounStatus, setCoupounStatus] = useState(true);
  const [orderConformation, setOrderConformation] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [orderError, setOrderError] = useState("");
  const { cart, setCart, headerLocation } = useContext(CartContext);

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

  //checking applied coupoun is valid or not
  const checkCoupounStatus = () => {
    setCoupounStatus(false);
  };

  //placing and canceling order conformation popup button toggle
  const toggleOrderConformation = () => {
    setOrderError("");
    setOrderConformation(!orderConformation);
  };

  //final conformation: save the order in the backend, then show the thank you popup
  const placeTheOrder = async () => {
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
      customer_location: headerLocation,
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
      <div className="coupoun-code-container">
        <input
          type="text"
          placeholder="Coupoun Code"
          className="coupoun-code-input"
        />
        {!coupounStatus && <p className="coupoun-status">*Invalid Coupoun</p>}
        <button
          className="button apply-coupoun-button"
          onClick={checkCoupounStatus}
        >
          <p>Apply Coupoun</p>
          <FaArrowAltCircleRight size={30} />
        </button>
      </div>
      <div className="cart-summary-detail-container">
        <h1>Cart Summary</h1>
        <div className="cart-summary-each-container">
          <h2>Cart Items:</h2>
          <h1>{cart.length}</h1>
        </div>
        <div className="cart-summary-each-container">
          <h2>Cart Total:</h2>
          <h1>&#8377; {totalCartPrice}</h1>
        </div>
        <button
          className="button place-order-button"
          onClick={toggleOrderConformation}
        >
          <TbShoppingCartShare size={30} />
          <p>Place Order</p>
        </button>
        {orderConformation && (
          <div className="cart-order-conformation-container">
            <div className="order-conformation-container">
              <h1 className="order-conformation-heading">Order Confirmation</h1>
              <table className="order-conformation-table">
                <thead className="table-heading-row">
                  <tr>
                    <th className="table-heading-name">Name</th>
                    <th className="table-heading-name">Price</th>
                    <th className="table-heading-name">Quantity</th>
                    <th className="table-heading-name">Subtotal</th>
                  </tr>
                </thead>
                <tbody>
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
                      <tr key={id} className="table-cart-item-row">
                        <td className="cart-item-data-cell item-name-row">
                          <img
                            src={foodLabelImg}
                            alt={foodLabel}
                            className="food-label-img-cart"
                          />
                          <p>{itemName}</p>
                        </td>
                        <td className="cart-item-data-cell">{price}</td>
                        <td className="cart-item-data-cell">{quantity}</td>
                        <td className="cart-item-data-cell">
                          {price * quantity}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <div className="table-ending-container">
                <p>{totalCartQuantities}</p>
                <p>&#8377; {totalCartPrice}</p>
              </div>
              {orderError && <p className="order-error">{orderError}</p>}
              <div className="cart-order-conformation-buttons">
                <button
                  className="button conform-button"
                  onClick={placeTheOrder}
                  disabled={placingOrder}
                >
                  {placingOrder ? "Placing..." : "Confirm"}
                </button>
                <button
                  className="button cancel-button"
                  onClick={toggleOrderConformation}
                >
                  Cancel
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
