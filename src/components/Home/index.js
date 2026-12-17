import { useState, useEffect } from "react";
import Cookies from "js-cookie";
import { Link, useHistory } from "react-router-dom";
import { MdOutlineDining, MdOutlineDeliveryDining } from "react-icons/md";
import { IoFastFoodOutline } from "react-icons/io5";
import { TfiGift } from "react-icons/tfi";
import { FaStar, FaArrowRight, FaQuoteLeft } from "react-icons/fa";
import Header from "../Header";
import Footer from "../Footer";
import "./index.scss";
import FailureView from "../FailureView";
import LoadingView from "../LoadingView";
import { menuCategories } from "../MenuSlider";
import { API_URL } from "../../config";
import { endSession, isSessionRejected } from "../../session";

const apiConstants = {
  initial: "INITIAL",
  inProgress: "IN_PROGRESS",
  success: "SUCCESS",
  failure: "FAILURE",
};

const services = [
  {
    icon: MdOutlineDining,
    title: "Dining",
    text: "Delight your dining with our flavors and presentation",
  },
  {
    icon: MdOutlineDeliveryDining,
    title: "Fast delivery",
    text: "We deliver your order promptly to your door",
  },
  {
    icon: IoFastFoodOutline,
    title: "Online ordering",
    text: "Explore menu & order with ease using our Online Ordering",
  },
  {
    icon: TfiGift,
    title: "Gift cards",
    text: "Giving the gift of exceptional dining with Cravings Gift Cards",
  },
];

// "rajini" -> "Rajini"
const capitalize = (text) =>
  text ? text[0].toUpperCase() + text.slice(1) : "";

function Home() {
  const history = useHistory();
  const [apiStatus, setApiStatus] = useState({
    status: apiConstants.initial,
    data: null,
  });

  //function to get data from backend using fetch method
  const displayHomeContent = async () => {
    setApiStatus({
      status: apiConstants.inProgress,
      data: null,
    });

    const jwtToken = Cookies.get("jwt_token");
    const url = `${API_URL}`;

    const options = {
      method: "GET",
      headers: {
        authorization: `Bearer ${jwtToken}`,
      },
    };

    //a network error (server down, no internet) shows the retry screen
    //instead of leaving the page stuck on loading
    try {
      const response = await fetch(url, options);

      if (isSessionRejected(response)) {
        endSession(history);
        return;
      }
      if (response.ok) {
        //an empty answer means the logged-in account no longer exists
        const text = await response.text();
        if (text === "") {
          endSession(history);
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
    } catch (error) {
      setApiStatus({
        status: apiConstants.failure,
        data: null,
      });
    }
  };

  useEffect(() => {
    displayHomeContent();
    //load once when the page opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  //function to render the success view of home page
  const renderSuccessView = () => {
    const { data } = apiStatus;

    localStorage.setItem("user_details", JSON.stringify(data));
    const firstName = capitalize(data && data.username);
    return (
      <>
        <Header />
        <div className="home-main-container">
          {/* banner */}
          <section className="home-banner-section">
            <div className="banner-section-content">
              {firstName && (
                <p className="home-greeting">Hi {firstName}, hungry? 👋</p>
              )}
              <h1>
                Dive into Delights Of Delectable{" "}
                <span className="text-highlight">Food</span>
              </h1>
              <p className="banner-section-description">
                Where Each Plate Weaves a Story of Culinary Mastery and
                Passionate Craftsmanship
              </p>
              <div className="home-banner-buttons">
                <Link to="/menu" className="home-primary-button">
                  Order Now <FaArrowRight aria-hidden="true" />
                </Link>
                <Link to="/about" className="home-secondary-button">
                  Our story
                </Link>
              </div>
              <div className="home-banner-rating">
                <FaStar aria-hidden="true" />
                <strong>4.9</strong>
                <span>from 1.6k reviews</span>
              </div>
            </div>
            <div className="banner-image-wrap">
              <img
                src="https://res.cloudinary.com/dlefoxknm/image/upload/v1722361938/Banner_Image_rsu5sh.png"
                alt="A plate of our food"
                className="banner-image"
              />
            </div>
          </section>

          {/* categories */}
          <section className="customer-favorites-section">
            <div className="home-section-header reveal">
              <div>
                <p className="section-heading">Customers favorites</p>
                <h2 className="section-sub-heading">Popular Categories</h2>
              </div>
              <Link to="/menu" className="home-see-all">
                See full menu <FaArrowRight aria-hidden="true" />
              </Link>
            </div>
            <ul className="fav-item-list">
              {menuCategories.map((category, index) => (
                <li
                  key={category.id}
                  className="reveal-zoom"
                  style={{ "--reveal-delay": `${Math.min(index, 7) * 0.06}s` }}
                >
                  <Link
                    to={{ pathname: "/menu", state: { category: category.name } }}
                    className="fav-item"
                  >
                    <span className="fav-item-img-wrap">
                      <img
                        src={category.imgUrl}
                        alt=""
                        className="item-img-bg"
                        draggable={false}
                      />
                    </span>
                    <span className="fav-item-names">{category.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          {/* testimonial */}
          <section className="testimonials-section">
            <img
              src="https://res.cloudinary.com/dlefoxknm/image/upload/v1722415478/Testimonials_Image_u2q72g.png"
              alt="Our head chef"
              className="our-best-cheif reveal-left"
            />
            <div className="customer-feedback-content-container reveal-right">
              <p className="section-heading">Testimonials</p>
              <h2 className="section-sub-heading">
                What Our Customers Say About Us
              </h2>
              <blockquote className="customer-feedback">
                <FaQuoteLeft className="customer-feedback-quote" aria-hidden="true" />
                I had the pleasure of dining at Spicy Cravings last night, and
                I'm still raving about the experience! The attention to detail
                in presentation and service was impeccable
              </blockquote>
              <div className="customer-feedback-container">
                <img
                  src="https://res.cloudinary.com/dlefoxknm/image/upload/v1722415502/Mask_group_flfvrm.png"
                  alt=""
                />
                <div>
                  <p className="customer-feedback-heading">Customer Feedback</p>
                  <div className="feedback-detail-container">
                    <FaStar aria-hidden="true" />
                    <p className="customer-rating">4.9</p>
                    <p className="rating-count">(1.6k Reviews)</p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* services */}
          <section className="service-section">
            <div className="service-section-main-content reveal-left">
              <p className="section-heading">Our story & services</p>
              <h2 className="section-sub-heading">
                Our Culinary Journey & Services
              </h2>
              <p className="service-content-description">
                Rooted in passion, we curate unforgettable dining experiences
                and offer exceptional services, blending culinary artistry with
                warm hospitality.
              </p>
              <Link to="/about" className="home-primary-button">
                Explore Now <FaArrowRight aria-hidden="true" />
              </Link>
            </div>
            <ul className="serivce-list">
              {services.map(({ icon: Icon, title, text }, index) => (
                <li
                  key={title}
                  className="service-items reveal-zoom"
                  style={{ "--reveal-delay": `${index * 0.12}s` }}
                >
                  <span className="service-icon" aria-hidden="true">
                    <Icon />
                  </span>
                  <h3 className="service-heading">{title}</h3>
                  <p className="service-description">{text}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>
        <Footer />
      </>
    );
  };

  //function to render the loading view of home page
  const renderLoadingView = () => <LoadingView />;

  //function to render the failure view of home page
  const renderFailureView = () => <FailureView reload={displayHomeContent} />;

  //function having switch statement to render the different view based on the api status
  const renderHomePage = () => {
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

  return renderHomePage();
}

export default Home;
