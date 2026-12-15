import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import Cookies from "js-cookie";
import { format } from "date-fns";
import Header from "../Header";
import Footer from "../Footer";
import LoadingView from "../LoadingView";
import FailureView from "../FailureView";
import "./index.scss";
import { API_URL } from "../../config";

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

function OrderHistory() {
  const [apiStatus, setApiStatus] = useState({
    status: apiConstants.initial,
    data: null,
  });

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
      if (!response.ok) {
        throw new Error(await response.text());
      }
      const responseData = await response.json();

      const formattedData = responseData.map((order) => ({
        orderId: order.order_id,
        orderPlaced: order.order_placed,
        location: order.location,
        totalAmount: order.total_amount,
        cartItems: order.cart_items.map((item) => ({
          id: item.id,
          itemName: item.itemName,
          price: item.price,
          foodLabel: item.foodLabel,
          quantity: item.quantity || 1,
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
  }, []);

  const renderNoOrderHistory = () => (
    <div className="no-order-history-container">
      <div className="no-order-history-sub-container">
        <img
          src="https://res.cloudinary.com/dlefoxknm/image/upload/v1723567495/NoOrderHistoryImg_q68gdy.png"
          alt="no order history"
          className="no-order-history-img"
        />
        <Link to="menu" className="dine-into-menu-link">
          Dive Into Menu
        </Link>
      </div>
    </div>
  );

  const renderOrderCard = (order, index) => {
    const { orderId, orderPlaced, location, totalAmount, cartItems } = order;

    let totalQuantity = 0;
    let itemsTotal = 0;
    cartItems.forEach((item) => {
      totalQuantity += item.quantity;
      itemsTotal += item.price * item.quantity;
    });

    return (
      <li
        key={orderId}
        className="order-card reveal"
        style={{ "--reveal-delay": `${Math.min(index, 5) * 0.1}s` }}
      >
        <div className="order-card-header">
          <h2 className="order-number">Order No: #{orderId}</h2>
          <p className="order-date">{formatOrderDate(orderPlaced)}</p>
        </div>
        {location && <p className="order-location">Delivered to: {location}</p>}
        <table className="order-items-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Price</th>
              <th>Quantity</th>
              <th>Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {cartItems.map((item) => (
              <tr key={item.id}>
                <td className="order-item-name">
                  {foodLabelImages[item.foodLabel] && (
                    <img
                      src={foodLabelImages[item.foodLabel]}
                      alt={item.foodLabel}
                      className="order-food-label-img"
                    />
                  )}
                  <p>{item.itemName}</p>
                </td>
                <td>&#8377; {item.price}</td>
                <td>{item.quantity}</td>
                <td>&#8377; {item.price * item.quantity}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="order-card-footer">
          <p>Items: {totalQuantity}</p>
          <p className="order-total">
            Total: &#8377; {totalAmount ?? itemsTotal}
          </p>
        </div>
      </li>
    );
  };

  const renderSuccessView = () => {
    const { data } = apiStatus;
    if (data.length === 0) {
      return renderNoOrderHistory();
    }
    return <ul className="order-list">{data.map(renderOrderCard)}</ul>;
  };

  const renderOrderHistory = () => {
    const { status } = apiStatus;
    switch (status) {
      case apiConstants.inProgress:
        return <LoadingView />;
      case apiConstants.success:
        return renderSuccessView();
      case apiConstants.failure:
        return <FailureView reload={getOrderHistory} />;
      default:
        return null;
    }
  };

  return (
    <>
      <Header />
      <div className="order-history-main-container">
        <h1>Order History</h1>
        {renderOrderHistory()}
      </div>
      <Footer />
    </>
  );
}

export default OrderHistory;
