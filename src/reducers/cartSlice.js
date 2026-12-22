import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { accountRequest, getUsername } from "../accountApi";

const initialState = {
  items: [],
  //whose cart this is, once their saved cart has loaded (null before that),
  //so a save never lands on another account
  owner: null,
  loadingFor: null,
};

const fetchCart = createAsyncThunk(
  "cart/fetch",
  async (owner) => (await accountRequest("/saved-cart")).items,
  {
    condition: (owner, { getState }) => {
      const { cart } = getState();
      return cart.owner !== owner && cart.loadingFor !== owner;
    },
  }
);

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    //add a dish; one that is already in the cart gets more of it
    addToCart: (state, action) => {
      const item = action.payload;
      const existingItem = state.items.find((i) => i.id === item.id);
      if (existingItem) {
        existingItem.quantity += item.quantity;
      } else {
        state.items.push(item);
      }
    },
    removeFromCart: (state, action) => {
      state.items = state.items.filter((i) => i.id !== action.payload);
    },
    //{ id, change }: change is +1 or -1; the last one takes the dish out.
    //The sum is done here, so quick clicks can't miss each other
    updateQuantity: (state, action) => {
      const { id, change } = action.payload;
      const item = state.items.find((i) => i.id === id);
      if (!item) return;
      item.quantity += change;
      if (item.quantity < 1) {
        state.items = state.items.filter((i) => i.id !== id);
      }
    },
    //swap the whole cart, eg: "Order again"
    replaceCart: (state, action) => {
      state.items = action.payload;
    },
    clearCart: (state) => {
      state.items = [];
    },
    //nobody is logged in any more
    resetCart: () => initialState,
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCart.pending, (state, action) => {
        state.loadingFor = action.meta.arg;
      })
      .addCase(fetchCart.fulfilled, (state, action) => {
        const owner = action.meta.arg;
        //someone else has logged in since
        if (state.loadingFor !== owner) return;
        //dishes picked before the saved cart arrived win, unless they were
        //another account's
        const keepLocal = state.owner === null && state.items.length > 0;
        if (!keepLocal) state.items = action.payload;
        state.owner = owner;
        state.loadingFor = null;
      })
      .addCase(fetchCart.rejected, (state, action) => {
        if (state.loadingFor !== action.meta.arg) return;
        //no owner, so nothing is saved over the cart that didn't load; the
        //next page tries again
        if (state.owner !== null) state.items = [];
        state.owner = null;
        state.loadingFor = null;
      });
  },
});

export const {
  addToCart,
  removeFromCart,
  updateQuantity,
  replaceCart,
  clearCart,
  resetCart,
} = cartSlice.actions;

//load the logged-in user's saved cart, once per user (the header asks on
//every page)
export const loadCart = () => (dispatch, getState) => {
  const owner = getUsername();
  if (owner) return dispatch(fetchCart(owner));
  if (getState().cart.owner !== null) dispatch(resetCart());
  return undefined;
};

export const selectCart = (state) => state.cart.items;

//saves each change to the account, a moment after the last one (added to the
//store in store.js)
export const saveCartListener = {
  predicate: (action, current, previous) => {
    if (!current.cart.owner) return false;
    const itemsChanged = current.cart.items !== previous.cart.items;
    //a cart that just loaded is already saved, unless local dishes won
    return fetchCart.fulfilled.match(action) ? !itemsChanged : itemsChanged;
  },
  effect: async (action, { getState, cancelActiveListeners, delay }) => {
    cancelActiveListeners();
    await delay(500);
    const { items, owner } = getState().cart;
    if (!owner || getUsername() !== owner) return;
    try {
      await accountRequest("/saved-cart", "PUT", {
        items: items.map(({ id, quantity }) => ({ id, quantity })),
      });
    } catch (error) {
      //not saved this time; the next change tries again
    }
  },
};

export default cartSlice.reducer;
