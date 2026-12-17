import { createContext, useCallback, useRef, useState } from "react";
import Cookies from "js-cookie";
import { API_URL } from "../../config";

const CartContext = createContext([]);

const emptyBook = { addresses: [], selectedId: null };

const getUsername = () => {
  try {
    const userDetails = JSON.parse(localStorage.getItem("user_details"));
    return userDetails && userDetails.username ? userDetails.username : null;
  } catch (error) {
    return null;
  }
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

//calls the address API as the logged-in user; resolves to the address book
const addressRequest = async (path, method = "GET", body) => {
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        authorization: `Bearer ${Cookies.get("jwt_token")}`,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    throw new Error("Could not reach the server. Please try again.");
  }
  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || "Something went wrong. Please try again.");
  }
  return response.json();
};

//the text sent with an order, eg: "Home: 12 Gandhi Street, Chennai (13.08270, 80.27070)"
export const formatDeliveryAddress = (address) => {
  if (!address) return "";
  const coordinates =
    address.lat !== undefined && address.lat !== null
      ? ` (${Number(address.lat).toFixed(5)}, ${Number(address.lng).toFixed(5)})`
      : "";
  return `${address.tag}: ${address.address}${coordinates}`;
};

export const CartProvider = ({ children }) => {
  //initial values for the cart content component
  const [cart, setCart] = useState([]);
  //saved addresses come from the database, separately for each user.
  //owner: whose book this is; status: "idle", "loading", "ready" or "error"
  const [addressBook, setAddressBook] = useState({
    owner: null,
    status: "idle",
    ...emptyBook,
  });
  //latest book, so optimistic changes can be undone when a request fails
  const bookRef = useRef(addressBook);
  bookRef.current = addressBook;
  const [addressError, setAddressError] = useState("");
  const [showAddressModal, setShowAddressModal] = useState(false);
  //what the address popup opens on: null (the list), { type: "add" } or { type: "edit", id }
  const [addressModalRequest, setAddressModalRequest] = useState(null);

  const openAddressModal = (request = null) => {
    setAddressModalRequest(request);
    setShowAddressModal(true);
  };

  const applyBook = (owner, book) =>
    setAddressBook({
      owner,
      status: "ready",
      addresses: book.addresses,
      selectedId: book.selectedId,
    });

  //the address book belongs to whoever is logged in: the header calls this on
  //every page. It loads once per user, so a different user never sees the
  //previous user's addresses and page changes don't refetch.
  const reloadAddresses = useCallback(async (force = false) => {
    const owner = getUsername();
    const current = bookRef.current;
    if (!owner) {
      setAddressBook({ owner: null, status: "idle", ...emptyBook });
      return;
    }
    if (
      !force &&
      current.owner === owner &&
      (current.status === "ready" || current.status === "loading")
    ) {
      return;
    }
    setAddressBook({ owner, status: "loading", ...emptyBook });
    try {
      let book = await addressRequest("/addresses");
      //first visit after the move to the database: bring along addresses
      //this browser saved before, then forget the browser copy
      const legacy = readLegacyBook(owner);
      if (legacy) {
        if (book.addresses.length === 0) {
          book = await addressRequest("/addresses/import", "POST", legacy);
        }
        localStorage.removeItem(legacyStorageKey(owner));
      }
      if (getUsername() === owner) applyBook(owner, book);
    } catch (error) {
      if (getUsername() === owner) {
        setAddressBook({ owner, status: "error", ...emptyBook });
      }
    }
  }, []);

  const { addresses, selectedId, status: addressStatus } = addressBook;
  const deliveryAddress =
    addresses.find((address) => address.id === selectedId) || null;

  //runs a change on the server and shows its result. With "optimistic" the
  //screen changes first and goes back if the server refuses.
  const changeAddresses = async (request, optimistic) => {
    const owner = getUsername();
    const before = bookRef.current;
    setAddressError("");
    if (optimistic) {
      setAddressBook({ ...before, ...optimistic(before) });
    }
    try {
      const book = await request();
      if (getUsername() === owner) applyBook(owner, book);
      return book;
    } catch (error) {
      if (optimistic && getUsername() === owner) setAddressBook(before);
      setAddressError(error.message);
      throw error;
    }
  };

  //add a new address and make it the delivery address
  const addAddress = (address) =>
    changeAddresses(() => addressRequest("/addresses", "POST", address));

  //change a saved address in place and make it the delivery address
  const updateAddress = (id, changes) =>
    changeAddresses(() =>
      addressRequest(`/addresses/${id}`, "PUT", changes)
    );

  const selectAddress = (id) =>
    changeAddresses(
      () => addressRequest(`/addresses/${id}/select`, "PUT"),
      () => ({ selectedId: id })
    );

  const removeAddress = (id) =>
    changeAddresses(
      () => addressRequest(`/addresses/${id}`, "DELETE"),
      (book) => {
        const remaining = book.addresses.filter((address) => address.id !== id);
        return {
          addresses: remaining,
          selectedId:
            book.selectedId === id
              ? remaining.length > 0
                ? remaining[0].id
                : null
              : book.selectedId,
        };
      }
    );

  return (
    <CartContext.Provider
      value={{
        cart,
        setCart,
        savedAddresses: addresses,
        deliveryAddress,
        addressStatus,
        addressError,
        clearAddressError: () => setAddressError(""),
        addAddress,
        selectAddress,
        updateAddress,
        removeAddress,
        reloadAddresses,
        showAddressModal,
        setShowAddressModal,
        openAddressModal,
        addressModalRequest,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export default CartContext;
