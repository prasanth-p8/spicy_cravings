//short one-line descriptions shown on each dish card in the Menu page.
//keyed by the dish's item_code from the backend menu table, so a renamed
//dish keeps its description. A dish with no entry simply shows none.
const menuDescriptions = {
  //Burger
  1: "Crispy veg patty, fresh lettuce and creamy mayo in a soft bun.",
  2: "Golden fries and veggies with tangy sauce in a bun.",
  3: "Spiced paneer patty with onion, lettuce and our house sauce.",
  4: "Fluffy egg patty with cheese, onion and a hint of pepper.",
  5: "Juicy crumb-fried chicken with lettuce and smoky mayo.",

  //Pizza
  6: "Classic tomato base loaded with capsicum, onion and tomato.",
  56: "Sweet corn and mozzarella on a herby tomato base.",
  57: "Masala fries and jalapenos on a fiery, cheesy pizza.",
  58: "Sauteed mushrooms with oregano and plenty of cheese.",
  59: "Tikka-spiced paneer cubes with onion and capsicum.",
  60: "Loaded with corn, mushroom, capsicum, onion and olives.",
  61: "Spicy chicken chunks with onion on a cheesy base.",

  //Bread Omelette
  62: "Fluffy masala omelette folded in buttery toasted bread.",
  63: "Egg omelette with grated paneer, toasted in butter.",
  64: "Mushroom-filled omelette between golden toasted bread.",
  65: "Veggie-packed omelette with onion, tomato and capsicum.",
  67: "Green chilli and pepper omelette for spice lovers.",
  68: "Omelette with shredded spiced chicken in crispy bread.",

  //Fried Momos
  69: "Crispy fried dumplings stuffed with minced chicken.",
  70: "Juicy chicken momos tossed in a hot and spicy sauce.",
  71: "Fried chicken momos coated in tangy Manchurian gravy.",

  //Sandwich
  72: "Cucumber, tomato and onion with mint chutney, grilled.",
  73: "Crispy fries and cheese pressed in grilled bread.",
  74: "Sweet corn in a creamy, cheesy grilled sandwich.",
  75: "Melted cheese with green chilli for a spicy kick.",
  76: "Buttery mushrooms and cheese, grilled till golden.",
  77: "Packed with fresh veggies, cheese and green chutney.",
  78: "Spiced paneer filling with onion and capsicum, grilled.",
  79: "Tender spiced chicken with mayo in grilled bread.",
  80: "Triple-decker with chicken, egg, cheese and veggies.",

  //Coolers
  81: "Fresh mint, lime and soda over plenty of ice.",
  82: "Strawberry, mint and lime topped with chilled soda.",
  83: "Extra mint and lime for a cool, zesty refresher.",
  84: "Simple and refreshing lime soda with fresh mint.",
  85: "Freshly blended watermelon, light and chilled.",
  86: "Bright blue citrus cooler with a fizzy finish.",

  //Fries
  87: "Classic golden fries, crispy outside and soft inside.",
  88: "Fries tossed with chaat masala, onion and chutneys.",
  89: "Crispy fries dusted with hot piri piri seasoning.",
  90: "Fries topped with spicy chicken bites and mayo.",

  //Maggi
  91: "Masala Maggi cooked with onion, tomato and peas.",
  92: "Masala Maggi with sweet corn and a buttery finish.",
  93: "Masala Maggi tossed with sauteed mushrooms.",
  94: "Masala Maggi loaded with fresh mixed vegetables.",
  95: "Masala Maggi with scrambled egg and black pepper.",
  96: "Masala Maggi with spicy shredded chicken.",
};

export const getMenuDescription = (itemCode) => menuDescriptions[itemCode] || "";

export default menuDescriptions;
