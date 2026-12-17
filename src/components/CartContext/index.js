import { createContext, useCallback, useState } from "react";

const CartContext = createContext([]);

//saved addresses are kept in localStorage, separately for each user
const getStorageKey = () => {
  const userDetails = JSON.parse(localStorage.getItem("user_details"));
  return userDetails && userDetails.username
    ? `saved_addresses_${userDetails.username}`
    : "saved_addresses";
};

const loadAddressBook = () => {
  try {
    const stored = JSON.parse(localStorage.getItem(getStorageKey()));
    if (stored && Array.isArray(stored.addresses)) {
      return stored;
    }
  } catch (error) {
    //ignore a broken entry and start with an empty address book
  }
  return { addresses: [], selectedId: null };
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
  const [addressBook, setAddressBook] = useState(() => ({
    key: getStorageKey(),
    ...loadAddressBook(),
  }));
  const [showAddressModal, setShowAddressModal] = useState(false);
  //what the address popup opens on: null (the list), { type: "add" } or { type: "edit", id }
  const [addressModalRequest, setAddressModalRequest] = useState(null);

  const openAddressModal = (request = null) => {
    setAddressModalRequest(request);
    setShowAddressModal(true);
  };

  //the address book belongs to whoever is logged in: the header calls this on
  //every page so a different user never sees the previous user's addresses
  const reloadAddresses = useCallback(() => {
    const key = getStorageKey();
    setAddressBook((current) =>
      current.key === key ? current : { key, ...loadAddressBook() }
    );
  }, []);

  const saveAddressBook = (book) => {
    const key = getStorageKey();
    setAddressBook({ key, ...book });
    localStorage.setItem(key, JSON.stringify(book));
  };

  const { addresses, selectedId } = addressBook;
  const deliveryAddress =
    addresses.find((address) => address.id === selectedId) || null;

  //add a new address and make it the delivery address
  const addAddress = (address) => {
    const newAddress = { ...address, id: Date.now().toString() };
    saveAddressBook({
      addresses: [...addresses, newAddress],
      selectedId: newAddress.id,
    });
  };

  const selectAddress = (id) => {
    saveAddressBook({ addresses, selectedId: id });
  };

  //change a saved address in place and make it the delivery address
  const updateAddress = (id, changes) => {
    saveAddressBook({
      addresses: addresses.map((address) =>
        address.id === id ? { ...address, ...changes, id } : address
      ),
      selectedId: id,
    });
  };

  const removeAddress = (id) => {
    const remaining = addresses.filter((address) => address.id !== id);
    saveAddressBook({
      addresses: remaining,
      selectedId:
        selectedId === id
          ? remaining.length > 0
            ? remaining[0].id
            : null
          : selectedId,
    });
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        setCart,
        savedAddresses: addresses,
        deliveryAddress,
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
