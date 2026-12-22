import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { accountRequest, getUsername } from "../accountApi";

const initialState = {
  //saved addresses come from the database, separately for each user.
  //owner: whose they are; status: "idle", "loading", "ready" or "error"
  owner: null,
  status: "idle",
  addresses: [],
  //id of the address orders go to
  selectedId: null,
  //why the last change failed, or ""
  error: "",
  showModal: false,
  //what the address popup opens on: null (the list), { type: "add" } or
  //{ type: "edit", id }
  modalRequest: null,
};

//where older versions of the site kept addresses in the browser
const legacyStorageKey = (username) => `saved_addresses_${username}`;

const readLegacyBook = (username) => {
  try {
    const stored = JSON.parse(localStorage.getItem(legacyStorageKey(username)));
    if (stored && Array.isArray(stored.addresses) && stored.addresses.length > 0) {
      return stored;
    }
  } catch (error) {
    //a broken entry has nothing worth moving
  }
  return null;
};

const fetchAddresses = createAsyncThunk(
  "addresses/fetch",
  async ({ owner }) => {
    let book = await accountRequest("/addresses");
    //first visit after the move to the database: bring along addresses
    //this browser saved before, then forget the browser copy
    const legacy = readLegacyBook(owner);
    if (legacy) {
      if (book.addresses.length === 0) {
        book = await accountRequest("/addresses/import", "POST", legacy);
      }
      localStorage.removeItem(legacyStorageKey(owner));
    }
    return book;
  },
  {
    condition: ({ owner, force }, { getState }) => {
      const current = getState().addresses;
      return (
        force ||
        current.owner !== owner ||
        (current.status !== "ready" && current.status !== "loading")
      );
    },
  }
);

const applyBook = (state, book) => {
  state.status = "ready";
  state.addresses = book.addresses;
  state.selectedId = book.selectedId;
};

const addressSlice = createSlice({
  name: "addresses",
  initialState,
  reducers: {
    //nobody is logged in any more
    resetAddresses: () => initialState,
    //payload: what to show before the server answers, or undefined
    changeStarted: (state, action) => {
      state.error = "";
      Object.assign(state, action.payload);
    },
    changeSaved: (state, action) => {
      const { owner, book } = action.payload;
      if (state.owner === owner) applyBook(state, book);
    },
    //before: the addresses to go back to, or null
    changeFailed: (state, action) => {
      const { owner, before, message } = action.payload;
      if (state.owner !== owner) return;
      Object.assign(state, before);
      state.error = message;
    },
    openAddressModal: (state, action) => {
      state.modalRequest = action.payload || null;
      state.showModal = true;
    },
    closeAddressModal: (state) => {
      state.showModal = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAddresses.pending, (state, action) => {
        state.owner = action.meta.arg.owner;
        state.status = "loading";
        state.addresses = [];
        state.selectedId = null;
      })
      .addCase(fetchAddresses.fulfilled, (state, action) => {
        //ignore an answer for someone who has logged out since
        if (state.owner === action.meta.arg.owner) {
          applyBook(state, action.payload);
        }
      })
      .addCase(fetchAddresses.rejected, (state, action) => {
        if (state.owner === action.meta.arg.owner) state.status = "error";
      });
  },
});

const { resetAddresses, changeStarted, changeSaved, changeFailed } =
  addressSlice.actions;
export const { openAddressModal, closeAddressModal } = addressSlice.actions;

//the header asks for these on every page. They load once per user, so a
//different user never sees the previous user's addresses and page changes
//don't refetch. force: load again anyway
export const loadAddresses = (force = false) => (dispatch, getState) => {
  const owner = getUsername();
  if (owner) return dispatch(fetchAddresses({ owner, force }));
  if (getState().addresses.owner !== null) dispatch(resetAddresses());
  return undefined;
};

//runs a change on the server and shows its result; rejects with the server's
//reason. With "preview" the screen changes first and goes back if the server
//refuses.
const changeAddresses =
  (path, method, body, preview) => async (dispatch, getState) => {
    const { owner, addresses, selectedId } = getState().addresses;
    dispatch(changeStarted(preview && preview({ addresses, selectedId })));
    try {
      const book = await accountRequest(path, method, body);
      dispatch(changeSaved({ owner, book }));
      return book;
    } catch (error) {
      dispatch(
        changeFailed({
          owner,
          before: preview ? { addresses, selectedId } : null,
          message: error.message,
        })
      );
      throw error;
    }
  };

//add a new address and make it the delivery address
export const addAddress = (address) =>
  changeAddresses("/addresses", "POST", address);

//change a saved address in place and make it the delivery address
export const updateAddress = (id, changes) =>
  changeAddresses(`/addresses/${id}`, "PUT", changes);

export const selectAddress = (id) =>
  changeAddresses(`/addresses/${id}/select`, "PUT", undefined, () => ({
    selectedId: id,
  }));

export const removeAddress = (id) =>
  changeAddresses(`/addresses/${id}`, "DELETE", undefined, (book) => {
    const remaining = book.addresses.filter((address) => address.id !== id);
    const nextId = remaining.length > 0 ? remaining[0].id : null;
    return {
      addresses: remaining,
      selectedId: book.selectedId === id ? nextId : book.selectedId,
    };
  });

export const selectSavedAddresses = (state) => state.addresses.addresses;
export const selectDeliveryAddress = ({ addresses }) =>
  addresses.addresses.find((each) => each.id === addresses.selectedId) || null;

//the text sent with an order, eg: "Home: 12 Gandhi Street, Chennai (13.08270, 80.27070)"
export const formatDeliveryAddress = (address) => {
  if (!address) return "";
  const coordinates =
    address.lat !== undefined && address.lat !== null
      ? ` (${Number(address.lat).toFixed(5)}, ${Number(address.lng).toFixed(5)})`
      : "";
  return `${address.tag}: ${address.address}${coordinates}`;
};

export default addressSlice.reducer;
