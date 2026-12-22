import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  FaHome,
  FaBriefcase,
  FaMapMarkerAlt,
  FaTrashAlt,
  FaPen,
} from "react-icons/fa";
import { MdMyLocation } from "react-icons/md";
import { IoMdClose } from "react-icons/io";
import {
  addAddress,
  closeAddressModal,
  removeAddress,
  selectAddress,
  selectDeliveryAddress,
  selectSavedAddresses,
  updateAddress,
} from "../../reducers/addressSlice";
import DeleteAddressConfirm from "../DeleteAddressConfirm";
import "./index.scss";

const tagOptions = [
  { id: "Home", icon: FaHome },
  { id: "Office", icon: FaBriefcase },
  { id: "Others", icon: FaMapMarkerAlt },
];

export const getTagIcon = (tag) => {
  const option = tagOptions.find((each) => each.id === tag);
  return option ? option.icon : FaMapMarkerAlt;
};

//ask the browser for the customer's position
const getCurrentPosition = () =>
  new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Your browser cannot share its location."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) =>
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        }),
      (error) =>
        reject(
          new Error(
            error.code === error.PERMISSION_DENIED
              ? "Location permission was denied. Allow it in your browser or type the address."
              : "Could not find your location. Please type the address."
          )
        ),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
    );
  });

//turn coordinates into a readable address (OpenStreetMap, no API key needed)
const lookUpAddress = async ({ lat, lng }) => {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=en`
    );
    if (response.ok) {
      const data = await response.json();
      if (data.display_name) return data.display_name;
    }
  } catch (error) {
    //fall back to the coordinates below
  }
  return `Pinned location (${lat.toFixed(5)}, ${lng.toFixed(5)})`;
};

const AddressModal = () => {
  const savedAddresses = useSelector(selectSavedAddresses);
  const deliveryAddress = useSelector(selectDeliveryAddress);
  const showAddressModal = useSelector((state) => state.addresses.showModal);
  const addressModalRequest = useSelector(
    (state) => state.addresses.modalRequest
  );
  const dispatch = useDispatch();

  const [showForm, setShowForm] = useState(false);
  //id of the saved address being edited, or null when adding a new one
  const [editingId, setEditingId] = useState(null);
  const [addressText, setAddressText] = useState("");
  const [tag, setTag] = useState("Home");
  const [customTag, setCustomTag] = useState("");
  const [coordinates, setCoordinates] = useState(null);
  const [locating, setLocating] = useState(false);
  const [message, setMessage] = useState("");
  //true while an address is being saved to the server
  const [saving, setSaving] = useState(false);
  //id of the saved address waiting for "Delete" to be confirmed
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  //fill the form with an address to edit, or empty it for a new one
  const openForm = (address = null) => {
    const isPresetTag =
      address && tagOptions.some((option) => option.id === address.tag);
    setEditingId(address ? address.id : null);
    setAddressText(address ? address.address : "");
    setTag(address ? (isPresetTag ? address.tag : "Others") : "Home");
    setCustomTag(address && !isPresetTag ? address.tag : "");
    setCoordinates(
      address && address.lat !== null && address.lat !== undefined
        ? { lat: address.lat, lng: address.lng }
        : null
    );
    setMessage("");
    setShowForm(true);
  };

  //open straight into the form when there is nothing saved yet
  useEffect(() => {
    if (showAddressModal) {
      setConfirmDeleteId(null);
      setSaving(false);
      const editTarget =
        addressModalRequest && addressModalRequest.type === "edit"
          ? savedAddresses.find((each) => each.id === addressModalRequest.id)
          : null;
      openForm(editTarget);
      setShowForm(
        Boolean(editTarget) ||
          (addressModalRequest && addressModalRequest.type === "add") ||
          savedAddresses.length === 0
      );
    }
    // only reset when the modal opens, not on every address change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showAddressModal]);

  if (!showAddressModal) return null;

  const closeModal = () => dispatch(closeAddressModal());

  //find the customer and fill in the address for them
  const locateCustomer = async () => {
    setLocating(true);
    setMessage("");
    try {
      const position = await getCurrentPosition();
      const address = await lookUpAddress(position);
      setCoordinates(position);
      setAddressText(address);
      return { position, address };
    } catch (error) {
      setMessage(error.message);
      return null;
    } finally {
      setLocating(false);
    }
  };

  const saveAddress = async (event) => {
    event.preventDefault();
    let address = addressText.trim();
    let position = coordinates;

    //the customer skipped typing: use where they are right now
    if (address === "") {
      const located = await locateCustomer();
      if (!located) return;
      address = located.address;
      position = located.position;
    }

    const label =
      tag === "Others" ? customTag.trim() || "Others" : tag;
    const details = {
      tag: label,
      address,
      lat: position ? position.lat : null,
      lng: position ? position.lng : null,
    };
    //addresses are saved in the database: wait for it, and keep the form
    //open with the reason if it fails
    setSaving(true);
    setMessage("");
    try {
      if (editingId) {
        await dispatch(updateAddress(editingId, details));
      } else {
        await dispatch(addAddress(details));
      }
      closeModal();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSaving(false);
    }
  };

  const chooseAddress = async (id) => {
    setMessage("");
    try {
      await dispatch(selectAddress(id));
      closeModal();
    } catch (error) {
      setMessage(error.message);
    }
  };

  const deleteAddress = async (id) => {
    setConfirmDeleteId(null);
    setMessage("");
    try {
      await dispatch(removeAddress(id));
    } catch (error) {
      setMessage(error.message);
    }
  };

  const renderSavedAddresses = () => (
    <>
      {message && (
        <p className="address-message" role="alert">
          {message}
        </p>
      )}
      <ul className="saved-address-list">
        {savedAddresses.map((each) => {
          const TagIcon = getTagIcon(each.tag);
          const isSelected = deliveryAddress && deliveryAddress.id === each.id;
          return (
            <li
              key={each.id}
              className={`saved-address-item ${isSelected ? "selected" : ""}`}
            >
              <button
                type="button"
                className="saved-address-select"
                onClick={() => chooseAddress(each.id)}
              >
                <TagIcon className="saved-address-icon" />
                <span className="saved-address-text">
                  <span className="saved-address-tag">{each.tag}</span>
                  <span className="saved-address-line">{each.address}</span>
                  {each.lat !== null && each.lat !== undefined && (
                    <span className="saved-address-pin">
                      <MdMyLocation /> Map location saved
                    </span>
                  )}
                </span>
              </button>
              <div className="saved-address-actions">
                <button
                  type="button"
                  className="saved-address-action saved-address-edit"
                  aria-label={`Edit ${each.tag} address`}
                  title="Edit"
                  onClick={() => openForm(each)}
                >
                  <FaPen />
                </button>
                <button
                  type="button"
                  className="saved-address-action saved-address-delete"
                  aria-label={`Delete ${each.tag} address`}
                  title="Delete"
                  onClick={() => setConfirmDeleteId(each.id)}
                  aria-expanded={confirmDeleteId === each.id}
                >
                  <FaTrashAlt />
                </button>
              </div>
              {confirmDeleteId === each.id && (
                <DeleteAddressConfirm
                  address={each}
                  addresses={savedAddresses}
                  deliveryAddress={deliveryAddress}
                  onCancel={() => setConfirmDeleteId(null)}
                  onConfirm={() => deleteAddress(each.id)}
                />
              )}
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        className="button add-address-button"
        onClick={() => openForm()}
      >
        + Add new address
      </button>
    </>
  );

  const renderAddressForm = () => (
    <form className="address-form" onSubmit={saveAddress}>
      <button
        type="button"
        className="use-location-button"
        onClick={locateCustomer}
        disabled={locating}
      >
        <MdMyLocation size={20} />
        {locating ? "Finding your location..." : "Use my current location"}
      </button>
      <p className="address-divider">or enter the address</p>
      <label htmlFor="deliveryAddress" className="address-label">
        Delivery address
      </label>
      <textarea
        id="deliveryAddress"
        className="address-input"
        rows={3}
        maxLength={500}
        placeholder="House / flat no., street, area, city, pincode"
        value={addressText}
        onChange={(e) => setAddressText(e.target.value)}
      />
      {coordinates && (
        <p className="address-hint">
          <MdMyLocation /> Your map location is saved so the rider can find you.
          You can still edit the address above.
        </p>
      )}
      <p className="address-label">Save as</p>
      <div className="address-tag-list">
        {tagOptions.map(({ id, icon: Icon }) => (
          <button
            type="button"
            key={id}
            className={`address-tag ${tag === id ? "active" : ""}`}
            onClick={() => setTag(id)}
          >
            <Icon /> {id}
          </button>
        ))}
      </div>
      {tag === "Others" && (
        <input
          type="text"
          className="address-input custom-tag-input"
          placeholder="Name this place, eg: Friend's house"
          value={customTag}
          maxLength={30}
          onChange={(e) => setCustomTag(e.target.value)}
        />
      )}
      {message && (
        <p className="address-message" role="alert">
          {message}
        </p>
      )}
      <p className="address-hint">
        Leave the address empty to use your current location.
      </p>
      <div className="address-form-buttons">
        {savedAddresses.length > 0 && (
          <button
            type="button"
            className="button address-cancel-button"
            onClick={() => setShowForm(false)}
          >
            Back
          </button>
        )}
        <button
          type="submit"
          className="button address-save-button"
          disabled={locating || saving}
        >
          {saving
            ? "Saving..."
            : editingId
            ? "Update address"
            : "Save address"}
        </button>
      </div>
    </form>
  );

  return (
    <div className="address-modal-backdrop" onClick={closeModal}>
      <div
        className="address-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="addressModalHeading"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="address-modal-header">
          <h2 id="addressModalHeading">
            {showForm
              ? editingId
                ? "Edit delivery address"
                : "Add delivery address"
              : "Choose delivery address"}
          </h2>
          <IoMdClose
            className="address-modal-close"
            onClick={closeModal}
            aria-label="Close"
          />
        </div>
        {showForm ? renderAddressForm() : renderSavedAddresses()}
      </div>
    </div>
  );
};

export default AddressModal;
