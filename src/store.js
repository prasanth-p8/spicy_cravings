import { configureStore, createListenerMiddleware } from "@reduxjs/toolkit";
import cartReducer, { saveCartListener } from "./reducers/cartSlice";
import addressReducer from "./reducers/addressSlice";

const listenerMiddleware = createListenerMiddleware();
listenerMiddleware.startListening(saveCartListener);

//state shared between pages. State only one page needs stays in that page.
const store = configureStore({
  reducer: {
    cart: cartReducer,
    addresses: addressReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().prepend(listenerMiddleware.middleware),
});

export default store;
