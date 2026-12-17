import { useState, useEffect, useContext, useRef } from "react";
import { Link, useHistory, useLocation } from "react-router-dom";
import Cookies from "js-cookie";
import ReactSlider from "../MenuSlider";
import { getMenuDescription } from "../../menuDescriptions";
import Header from "../Header";
import Footer from "../Footer";
import CartContext from "../CartContext";
import MenuFoodLabelFilter from "../MenuFoodLabelFilter";
import { FaStar, FaChevronRight } from "react-icons/fa";
import { FcClearFilters } from "react-icons/fc";
import { BsSearchHeart } from "react-icons/bs";
import {
  FiSearch,
  FiX,
  FiShoppingBag,
  FiPlus,
  FiMinus,
  FiTrash2,
} from "react-icons/fi";
import "./index.scss";
import LoadingView from "../LoadingView";
import FailureView from "../FailureView";
import { API_URL } from "../../config";
import { endSession, isSessionRejected } from "../../session";

const apiConstants = {
  initial: "INITIAL",
  inProgress: "IN_PROGRESS",
  success: "SUCCESS",
  failure: "FAILURE",
};

function Menu() {
  //the Home page can open the menu with one category already picked
  const location = useLocation();
  const history = useHistory();
  const [apiStatus, setApiStatus] = useState({
    status: apiConstants.initial,
    data: null,
  });
  //text typed in the search box
  const [searchItem, setSearchItem] = useState("");
  //the search actually applied (set when the user presses search/Enter);
  //kept so it stays applied when other filters change afterwards
  const [appliedSearch, setAppliedSearch] = useState("");
  //number of the newest menu request; replies to older ones are ignored so
  //a slow reply can't overwrite newer results
  const latestRequest = useRef(0);
  //categories picked in the "What's on your mind?" slider; several allowed
  const [foodCategories, setFoodCategories] = useState(() =>
    location.state && location.state.category ? [location.state.category] : []
  );
  const [foodLabelFilter, setFoodLabelFilter] = useState("");
  const [filters, setFilters] = useState({
    veg: false,
    egg: false,
    nonVeg: false,
  });

  const { cart, setCart } = useContext(CartContext);

  //function to get data from backend using fetch method
  const displayMenuContent = async () => {
    //first load: show the loading screen. Later loads (filters, search) keep
    //the page on screen and only dim the list, so nothing jumps around.
    setApiStatus((prev) =>
      prev.status === apiConstants.success
        ? { ...prev, refreshing: true }
        : { status: apiConstants.inProgress, data: null }
    );

    const requestId = ++latestRequest.current;
    const jwtToken = Cookies.get("jwt_token");
    //what this fetch filtered by, kept for the "N items for ..." title
    const searchTerm = appliedSearch;
    const appliedCategories = foodCategories;
    const appliedLabel = foodLabelFilter;
    //the backend filters by one category only: with exactly one picked it
    //filters there; with several it returns every category and we keep the
    //picked ones below
    const categoryParam = foodCategories.length === 1 ? foodCategories[0] : "";
    const url = `${API_URL}/menu?search_item=${encodeURIComponent(
      searchTerm
    )}&food_category=${encodeURIComponent(
      categoryParam
    )}&label=${encodeURIComponent(foodLabelFilter)}`;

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
      if (requestId !== latestRequest.current) return;
      setApiStatus({ status: apiConstants.failure, data: null });
      return;
    }
    if (requestId !== latestRequest.current) return;

    if (isSessionRejected(response)) {
      endSession(history);
      return;
    }
    if (response.ok) {
      const responseData = await response.json();
      if (requestId !== latestRequest.current) return;

      const formattedData = responseData
        .map((menu) => ({
          id: menu.item_code,
          itemName: menu.item_name,
          category: menu.category,
          price: menu.price,
          foodLabel: menu.food_label,
          mustTry: menu.must_try,
          imgUrl: menu.img_url,
        }))
        .filter(
          (menu) =>
            foodCategories.length === 0 ||
            foodCategories.includes(menu.category)
        );

      setApiStatus({
        status: apiConstants.success,
        data: formattedData,
        searchTerm,
        appliedCategories,
        appliedLabel,
      });
    } else {
      const responseData = await response.text();
      if (requestId !== latestRequest.current) return;
      setApiStatus({
        status: apiConstants.failure,
        data: responseData,
      });
    }
  };

  //how many of a dish are in the cart; the cards read this so their
  //counters stay right after filters change or the page is reopened
  const getCartQuantity = (id) => {
    const cartItem = cart.find((item) => item.id === id);
    return cartItem ? cartItem.quantity : 0;
  };

  //add one more of a dish to the cart
  const increaseItemQuantity = (id) => {
    const menuItem = apiStatus.data.find((item) => item.id === id);
    setCart((prevCart) =>
      prevCart.some((item) => item.id === id)
        ? prevCart.map((item) =>
            item.id === id ? { ...item, quantity: item.quantity + 1 } : item
          )
        : [...prevCart, { ...menuItem, quantity: 1 }]
    );
  };

  //take one of a dish out of the cart; the last one removes the dish
  const decreaseItemQuantity = (id) => {
    setCart((prevCart) =>
      prevCart.flatMap((item) => {
        if (item.id !== id) return [item];
        return item.quantity > 1
          ? [{ ...item, quantity: item.quantity - 1 }]
          : [];
      })
    );
  };

  //function used to filter the food label using their names
  //a click adds the category to the filter, a second click removes it
  const selectCategory = (name) => {
    setFoodCategories((prevState) =>
      prevState.includes(name)
        ? prevState.filter((category) => category !== name)
        : [...prevState, name]
    );
  };

  //useEffect hook is used to reload page after applying any of the filters
  useEffect(() => {
    displayMenuContent();
    // Refetch only when the filters change; displayMenuContent is recreated
    // every render, so listing it here would refetch on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appliedSearch, foodCategories, foodLabelFilter]);

  //apply the typed search; the effect above refetches with it together
  //with the category and Veg/Egg/Non Veg filters already chosen
  const applySearch = () => {
    const term = searchItem.trim();
    if (term !== "") {
      setAppliedSearch(term);
      setSearchItem("");
    }
  };

  //function used to search the menu item when user clicks the search button
  const searchMenuItem = () => {
    applySearch();
  };

  //function used to search the menu item when "Enter" key is pressed
  const searchMenuItemInput = (event) => {
    if (event.key === "Enter") {
      applySearch();
    }
  };

  //remove only the search; categories and Veg/Egg/Non Veg stay applied
  const clearSearch = () => {
    setAppliedSearch("");
  };

  //funciton used to clear the all filter applied (the effect refetches)
  const clearMenuFilter = () => {
    setAppliedSearch("");
    setSearchItem("");
    setFoodLabelFilter("");
    setFoodCategories([]);
    setFilters({ veg: false, egg: false, nonVeg: false });
  };

  const renderSuccessView = () => {
    const {
      data,
      searchTerm,
      refreshing,
      appliedCategories = [],
      appliedLabel = "",
    } = apiStatus;
    //categories and food label behind the current results, for the title
    const appliedFilterNames = [
      ...appliedCategories,
      ...(appliedLabel ? [appliedLabel] : []),
    ];
    const hasAppliedFilters = searchTerm || appliedFilterNames.length > 0;

    const burgerList = data.filter((menu) => menu.category === "Burger");
    const pizzaList = data.filter((menu) => menu.category === "Pizza");
    const breadOmeletteList = data.filter(
      (menu) => menu.category === "Bread Omelette"
    );
    const friedMomosList = data.filter(
      (menu) => menu.category === "Fried Momos"
    );
    const sandwichList = data.filter((menu) => menu.category === "Sandwich");
    const coolersList = data.filter((menu) => menu.category === "Coolers");
    const friesList = data.filter((menu) => menu.category === "Fries");
    const maggiList = data.filter((menu) => menu.category === "Maggi");

    const menuList = (item) => {
      const { id, itemName, price, foodLabel, mustTry, imgUrl } = item;
      const description = getMenuDescription(id);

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

      const quantity = getCartQuantity(id);
      const labelClass = foodLabel.toLowerCase().replace(" ", "-");

      return (
        <li key={id} className="menu-card reveal-zoom">
          <div className="menu-card-media">
            <img
              src={imgUrl}
              alt={itemName}
              className="menu-card-img"
              loading="lazy"
            />
            <span className={`menu-card-label ${labelClass}`}>
              <img src={foodLabelImg} alt="" aria-hidden="true" />
              {foodLabel}
            </span>
            {mustTry === "Yes" && (
              <span className="menu-card-bestseller" title="Best seller dish">
                <img
                  src="https://res.cloudinary.com/dlefoxknm/image/upload/v1724785710/best_seller_heart_ktx7bg.png"
                  alt=""
                  aria-hidden="true"
                />
                Bestseller
              </span>
            )}
          </div>
          <div className="menu-card-body">
            <h3 className="menu-card-name">{itemName}</h3>
            {description && (
              <p className="menu-card-description">{description}</p>
            )}
            <div className="menu-card-meta">
              <p className="menu-card-price">&#8377; {price}</p>
              <p className="menu-card-rating">
                <FaStar aria-hidden="true" /> 4.9
              </p>
            </div>
            {quantity === 0 ? (
              <button
                type="button"
                className="menu-card-add"
                onClick={() => increaseItemQuantity(id)}
                aria-label={`Add ${itemName} to cart`}
              >
                <FiPlus aria-hidden="true" /> Add
              </button>
            ) : (
              <div className="menu-card-stepper">
                <button
                  type="button"
                  onClick={() => decreaseItemQuantity(id)}
                  aria-label={
                    quantity === 1
                      ? `Remove ${itemName} from cart`
                      : `One less ${itemName}`
                  }
                >
                  {quantity === 1 ? <FiTrash2 /> : <FiMinus />}
                </button>
                <span key={quantity} className="menu-card-quantity" aria-live="polite">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => increaseItemQuantity(id)}
                  aria-label={`One more ${itemName}`}
                >
                  <FiPlus />
                </button>
              </div>
            )}
          </div>
        </li>
      );
    };

    //totals for the "dishes added / View Cart" bar at the bottom
    const cartQuantity = cart.reduce((sum, item) => sum + item.quantity, 0);
    const cartTotal = cart.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );

    return (
      <>
        <Header />
        <section className="menu-main-contaier">
          <h1 className="menu-main-heading">What's on your mind?</h1>
          <ReactSlider
            selectCategory={selectCategory}
            activeCategories={foodCategories}
          />
          <div className="clear-filter-button-container">
            <button
              className="button clear-filter-button"
              onClick={clearMenuFilter}
            >
              <FcClearFilters size={25} />
              <p>Clear All Filters</p>
            </button>
          </div>
          <div className="menu-filter-container">
            <div className="search-input-container" role="search">
              <FiSearch className="search-leading-icon" aria-hidden="true" />
              <input
                type="search"
                placeholder="Search burgers, fries, mojitos..."
                aria-label="Search the menu"
                className="menu-search-input"
                value={searchItem}
                onChange={(e) => setSearchItem(e.target.value)}
                onKeyDown={searchMenuItemInput}
              />
              {searchItem && (
                <button
                  type="button"
                  className="search-clear-text"
                  onClick={() => setSearchItem("")}
                  aria-label="Clear typed text"
                >
                  <FiX />
                </button>
              )}
              <button
                type="button"
                className="menu-search-button"
                onClick={searchMenuItem}
                disabled={searchItem.trim() === ""}
              >
                <BsSearchHeart size={18} aria-hidden="true" />
                <span className="menu-search-button-text">Search</span>
              </button>
            </div>
            <MenuFoodLabelFilter
              filters={filters}
              setFilters={setFilters}
              filterFoodLabel={setFoodLabelFilter}
            />
          </div>
          {hasAppliedFilters && (
            <div
              className={`search-result-title ${
                data.length === 0 ? "no-results" : ""
              }`}
              role="status"
            >
              <p>
                <span className="search-result-count">{data.length}</span>{" "}
                {data.length === 1 ? "item" : "items"}{" "}
                {data.length === 0 ? "found" : "available"}
                {searchTerm && (
                  <>
                    {" "}
                    for your search{" "}
                    <span className="search-result-term">
                      "{searchTerm.toUpperCase()}"
                    </span>
                  </>
                )}
                {appliedFilterNames.length > 0 && (
                  <>
                    {" "}
                    in{" "}
                    <span className="search-result-filters">
                      {appliedFilterNames.join(" · ")}
                    </span>
                  </>
                )}
              </p>
              {searchTerm && (
                <button
                  type="button"
                  className="search-result-clear"
                  onClick={clearSearch}
                >
                  Clear search
                </button>
              )}
            </div>
          )}
          {data.length !== 0 ? (
            <ul
              className={`category-menu-list ${
                refreshing ? "menu-refreshing" : ""
              }`}
              aria-busy={refreshing ? "true" : "false"}
            >
              <li>
                {burgerList.length !== 0 ? (
                  <h1>Burger ({burgerList.length})</h1>
                ) : (
                  ""
                )}
                <ul className="each-category-list">
                  {burgerList.map((item) => menuList(item))}
                </ul>
              </li>
              <li>
                {pizzaList.length !== 0 ? (
                  <h1>Pizza ({pizzaList.length})</h1>
                ) : (
                  ""
                )}
                <ul className="each-category-list">
                  {pizzaList.map((item) => menuList(item))}
                </ul>
              </li>
              <li>
                {breadOmeletteList.length !== 0 ? (
                  <h1>Bread Omelette ({breadOmeletteList.length})</h1>
                ) : (
                  ""
                )}
                <ul className="each-category-list">
                  {breadOmeletteList.map((item) => menuList(item))}
                </ul>
              </li>
              <li>
                {friedMomosList.length !== 0 ? (
                  <h1>Fried Momos ({friedMomosList.length})</h1>
                ) : (
                  ""
                )}
                <ul className="each-category-list">
                  {friedMomosList.map((item) => menuList(item))}
                </ul>
              </li>
              <li>
                {sandwichList.length !== 0 ? (
                  <h1>Sandwich ({sandwichList.length})</h1>
                ) : (
                  ""
                )}
                <ul className="each-category-list">
                  {sandwichList.map((item) => menuList(item))}
                </ul>
              </li>
              <li>
                {coolersList.length !== 0 ? (
                  <h1>Coolers ({coolersList.length})</h1>
                ) : (
                  ""
                )}
                <ul className="each-category-list">
                  {coolersList.map((item) => menuList(item))}
                </ul>
              </li>
              <li>
                {friesList.length !== 0 ? (
                  <h1>Fries ({friesList.length})</h1>
                ) : (
                  ""
                )}
                <ul className="each-category-list">
                  {friesList.map((item) => menuList(item))}
                </ul>
              </li>
              <li>
                {maggiList.length !== 0 ? (
                  <h1>Maggi ({maggiList.length})</h1>
                ) : (
                  ""
                )}
                <ul className="each-category-list">
                  {maggiList.map((item) => menuList(item))}
                </ul>
              </li>
            </ul>
          ) : (
            <div
              className={`no-menu-found-container ${
                refreshing ? "menu-refreshing" : ""
              }`}
              aria-busy={refreshing ? "true" : "false"}
            >
              <div className="no-menu-found-sub-container">
                <img
                  src="https://res.cloudinary.com/dlefoxknm/image/upload/v1723118288/No_Menu_Found_s0g7dg.jpg"
                  alt="no menu found"
                  className="no-menu-found"
                />
                <h1>NO MENU FOUND</h1>
                <p>
                  No dish matches all the filters you picked. Try removing a
                  filter or explore the rest of our menu!
                </p>
                <button
                  className="button no-menu-found-button"
                  onClick={clearMenuFilter}
                >
                  Back to Menu
                </button>
              </div>
            </div>
          )}
          {cart.length > 0 && (
            <div className="item-cart-popup-container">
              <div className="item-cart-popup" role="status">
                <div className="cart-popup-summary">
                  <span className="cart-popup-icon" aria-hidden="true">
                    <FiShoppingBag />
                    {/* key replays the pop animation when the count changes */}
                    <span key={cart.length} className="cart-count-number">
                      {cart.length}
                    </span>
                  </span>
                  <div className="cart-popup-text">
                    <p className="cart-popup-title">
                      {cart.length} {cart.length === 1 ? "dish" : "dishes"} ·{" "}
                      {cartQuantity} {cartQuantity === 1 ? "item" : "items"}
                    </p>
                    <p className="cart-popup-total">&#8377; {cartTotal}</p>
                  </div>
                </div>
                <Link to="/cart" className="view-cart-link">
                  View Cart
                  <FaChevronRight size={14} aria-hidden="true" />
                </Link>
              </div>
            </div>
          )}
        </section>
        <Footer />
      </>
    );
  };

  const renderLoadingView = () => <LoadingView />;

  const renderFailureView = () => <FailureView reload={displayMenuContent} />;

  const renderMenuPage = () => {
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

  return renderMenuPage();
}

export default Menu;
