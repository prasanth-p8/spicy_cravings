import { useRef } from "react";
import Slider from "react-slick";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import { FaCheck, FaChevronLeft, FaChevronRight } from "react-icons/fa";
import "./index.scss";

//array of object contains data for menu item to display the top slider filter.
const menuItems = [
  {
    id: 0,
    name: "Burger",
    imgUrl:
      "https://res.cloudinary.com/dlefoxknm/image/upload/v1723021877/Menu_Slider/Burger_b8br8t.png",
  },
  {
    id: 1,
    name: "Pizza",
    imgUrl:
      "https://res.cloudinary.com/dlefoxknm/image/upload/v1723021877/Menu_Slider/Pizza_mchetd.png",
  },
  {
    id: 2,
    name: "Bread Omelette",
    imgUrl:
      "https://res.cloudinary.com/dlefoxknm/image/upload/v1723021877/Menu_Slider/Bread_Omelette_aiefyt.png",
  },
  {
    id: 3,
    name: "Fried Momos",
    imgUrl:
      "https://res.cloudinary.com/dlefoxknm/image/upload/v1723021876/Menu_Slider/Fried_Momos_xknvww.png",
  },
  {
    id: 4,
    name: "Sandwich",
    imgUrl:
      "https://res.cloudinary.com/dlefoxknm/image/upload/v1723021878/Menu_Slider/Sandwich_ffdtoc.png",
  },
  {
    id: 5,
    name: "Coolers",
    imgUrl:
      "https://res.cloudinary.com/dlefoxknm/image/upload/v1723021877/Menu_Slider/Juice_bzb8tp.jpg",
  },
  {
    id: 6,
    name: "Fries",
    imgUrl:
      "https://res.cloudinary.com/dlefoxknm/image/upload/v1723021877/Menu_Slider/Fries_wdpkta.png",
  },
  {
    id: 7,
    name: "Maggi",
    imgUrl:
      "https://res.cloudinary.com/dlefoxknm/image/upload/v1723021877/Menu_Slider/Maggi_ddmhsy.jpg",
  },
];

//the menu categories with their pictures, also used by the Home page
export const menuCategories = menuItems;

//round arrow button; react-slick passes the className, onClick and
//"slick-disabled" state, and we draw our own icon instead of the theme's
//white font glyph, which can't be seen on the white page
function SliderArrow({ className, onClick, direction }) {
  const Icon = direction === "prev" ? FaChevronLeft : FaChevronRight;
  return (
    <button
      type="button"
      className={`${className} slider-arrow slider-arrow-${direction}`}
      onClick={onClick}
      aria-label={direction === "prev" ? "Previous categories" : "Next categories"}
    >
      <Icon />
    </button>
  );
}

function ReactSlider(props) {
  const settings = {
    prevArrow: <SliderArrow direction="prev" />,
    nextArrow: <SliderArrow direction="next" />,
    infinite: true,
    speed: 500,
    slidesToShow: 5,
    slidesToScroll: 1,
    //a drag only has to cover 1/20 of the slider (about 40px on a laptop)
    //instead of 1/5 (about 160px), so normal drags no longer spring back
    touchThreshold: 20,
    //a longer drag moves past as many cards as you pulled, not always one
    swipeToSlide: true,
    responsive: [
      {
        breakpoint: 1200,
        settings: {
          slidesToShow: 4,
        },
      },
      {
        breakpoint: 900,
        settings: {
          slidesToShow: 3,
        },
      },
      {
        breakpoint: 600,
        settings: {
          slidesToShow: 2,
        },
      },
    ],
  };
  const { selectCategory, activeCategories = [] } = props;
  //where the mouse or finger went down, so letting go after a drag is not
  //treated as a click on the card underneath
  const pressStartX = useRef(null);
  const rememberPress = (event) => {
    pressStartX.current = event.clientX;
  };
  //keyboard presses (Enter/Space) report detail 0 and no real position
  const wasDragged = (event) =>
    event.detail !== 0 &&
    pressStartX.current !== null &&
    Math.abs(event.clientX - pressStartX.current) > 8;

  return (
    <div className="slider-container" onPointerDownCapture={rememberPress}>
      <Slider {...settings}>
        {menuItems.map((item) => {
          const { id, name, imgUrl } = item;
          //highlight every card whose category filter is applied right now
          const isActive = activeCategories.includes(name);

          const filterCategory = (event) => {
            if (wasDragged(event)) return;
            selectCategory(name);
          };
          return (
            //only the card itself applies the filter; the gap around it in
            //the slide does nothing
            <div key={id}>
              <button
                type="button"
                className={`slider-item ${isActive ? "slider-item-active" : ""}`}
                onClick={filterCategory}
                aria-pressed={isActive}
                title={isActive ? `Remove ${name} from the filter` : `Add ${name} to the filter`}
              >
                {isActive && (
                  <span className="slider-item-check" aria-hidden="true">
                    <FaCheck />
                  </span>
                )}
                <img
                  src={imgUrl}
                  alt=""
                  className="slider-image"
                  draggable={false}
                />
                <span className="slider-item-name">{name}</span>
              </button>
            </div>
          );
        })}
      </Slider>
    </div>
  );
}

export default ReactSlider;
