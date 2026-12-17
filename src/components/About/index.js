import { Link } from "react-router-dom";
import Header from "../Header";
import Footer from "../Footer";
import ReactPlayer from "react-player/youtube";
import {
  FaLeaf,
  FaHeart,
  FaUtensils,
  FaPizzaSlice,
  FaHamburger,
  FaGlassMartiniAlt,
  FaYoutube,
  FaArrowRight,
} from "react-icons/fa";
import { GiSandwich } from "react-icons/gi";

import "./index.scss";

const imageBase = "https://res.cloudinary.com/dlefoxknm/image/upload/";

//what the kitchen is known for, shown as chips under the story
const specialities = [
  { name: "Pizzas", icon: FaPizzaSlice },
  { name: "Burgers", icon: FaHamburger },
  { name: "Sandwiches", icon: GiSandwich },
  { name: "Mojitos", icon: FaGlassMartiniAlt },
];

const highlights = [
  {
    icon: FaLeaf,
    title: "Fresh ingredients",
    text: "Every dish is prepared with the freshest ingredients we can find.",
  },
  {
    icon: FaHeart,
    title: "A dash of love",
    text: "Made with care, so every bite is an explosion of flavour.",
  },
  {
    icon: FaUtensils,
    title: "Something for everyone",
    text: "From classic pizzas to cool mojitos, there's a pick for every taste.",
  },
];

function About() {
  const ckLiveYoutubeLink = "https://youtu.be/rlD71i_X1tU";
  return (
    <>
      <Header />
      <div className="about-main-container page-enter">
        {/* intro banner */}
        <section className="about-hero">
          <div className="about-hero-text">
            <p className="about-eyebrow">About Spicy Cravings</p>
            <h1 className="about-main-heading">
              The right place for your <span>spicy cravings</span> 🌶️
            </h1>
            <p className="about-hero-description">
              Welcome to Spicy Cravings, the ultimate destination for all your
              food indulgences in Pondicherry! We are passionate about bringing
              you a vibrant and delicious array of dishes that are sure to
              satisfy your cravings.
            </p>
            <div className="about-hero-buttons">
              <Link to="/menu" className="about-primary-button">
                Order Now <FaArrowRight aria-hidden="true" />
              </Link>
              <Link to="/" className="about-secondary-button">
                Back to home
              </Link>
            </div>
          </div>
          <div className="about-hero-image-wrap">
            <img
              src={`${imageBase}v1722515305/about-page-image-1_ajds4j.avif`}
              alt="Friends sharing a pizza"
              className="about-hero-image"
            />
          </div>
        </section>

        {/* our story */}
        <section className="about-story reveal-left">
          <div className="about-story-image-wrap">
            <img
              src={`${imageBase}v1722515305/about-page-image-2_tducbq.jpg`}
              alt="A freshly baked pizza"
              className="about-story-image"
            />
          </div>
          <div className="about-story-text">
            <p className="about-eyebrow">What we make</p>
            <h2 className="about-heading">Crafted fresh, full of flavour</h2>
            <p className="about-section-description">
              At Spicy Cravings, we specialize in crafting mouth-watering
              pizzas, juicy burgers, hearty sandwiches, and refreshing mojitos.
              Each dish is prepared with the freshest ingredients and a dash of
              love, ensuring that every bite is an explosion of flavor.
            </p>
            <ul className="about-chips">
              {specialities.map(({ name, icon: Icon }) => (
                <li key={name}>
                  <Icon aria-hidden="true" /> {name}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="about-story about-story-reverse reveal-right">
          <div className="about-story-image-wrap">
            <img
              src={`${imageBase}v1722515771/about-page-image-3_apl5na.jpg`}
              alt="A loaded burger"
              className="about-story-image"
            />
          </div>
          <div className="about-story-text">
            <p className="about-eyebrow">Why Spicy Cravings</p>
            <h2 className="about-heading">Made for every craving</h2>
            <p className="about-section-description">
              Whether you're in the mood for a classic pepperoni pizza, a
              loaded burger, a gourmet sandwich, or a cool mojito to refresh
              your senses, Spicy Cravings is the right place for you. We are
              committed to providing an unforgettable dining experience that
              caters to all your taste buds.
            </p>
          </div>
        </section>

        {/* three highlights */}
        <ul className="about-highlights">
          {highlights.map(({ icon: Icon, title, text }, index) => (
            <li
              key={title}
              className="about-highlight reveal"
              style={{ "--reveal-delay": `${index * 0.12}s` }}
            >
              <span className="about-highlight-icon" aria-hidden="true">
                <Icon />
              </span>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ul>

        {/* live session video */}
        <section className="about-video-card reveal">
          <div className="about-video-text">
            <p className="about-eyebrow">
              <FaYoutube aria-hidden="true" /> From our live session
            </p>
            <h2 className="about-heading">
              How to run a cloud kitchen business with delivery apps
            </h2>
          </div>
          <div className="about-video-frame">
            <ReactPlayer
              url={ckLiveYoutubeLink}
              controls
              width="100%"
              height="100%"
              className="about-video-player"
            />
          </div>
          <p className="about-section-description live-desc">
            In this live session, we explained how to run a cloud kitchen from
            scratch to an intermediate level. We covered topics such as applying
            for licenses, sourcing raw materials, reducing costs efficiently
            when starting your business, delivery partner app deductions, and
            approximate income and expenses in this business. We also addressed
            some commonly asked questions. We hope this live session has cleared
            some of your doubts. Feel free to reach out to us via WhatsApp,
            Instagram, or email for any queries. Your suggestions and feedback
            are always welcome.
          </p>
        </section>

        {/* closing call to action */}
        <section
          className="about-cta reveal"
          style={{
            "--cta-image": `url(${imageBase}v1722515771/about-page-image-4_xeysln.jpg)`,
          }}
        >
          <h2>So why wait?</h2>
          <p>
            Give in to your cravings and order now! Let us take you on a
            culinary journey that will leave you wanting more.
          </p>
          <Link to="/menu" className="about-primary-button">
            Order Now <FaArrowRight aria-hidden="true" />
          </Link>
        </section>
      </div>
      <Footer />
    </>
  );
}

export default About;
