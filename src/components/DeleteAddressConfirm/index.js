import { useEffect, useRef } from "react";
import { FaTrashAlt } from "react-icons/fa";
import "./index.scss";

//asks before a saved address is deleted; shown inside the address card
function DeleteAddressConfirm({ address, addresses, deliveryAddress, onCancel, onConfirm }) {
  const cancelRef = useRef(null);
  //latest cancel handler, so the effect below runs only once
  const onCancelRef = useRef(onCancel);
  onCancelRef.current = onCancel;

  //focus "Keep it" so a stray Enter never deletes; Esc also cancels
  useEffect(() => {
    if (cancelRef.current) cancelRef.current.focus();
    const cancelOnEscape = (event) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onCancelRef.current();
      }
    };
    window.addEventListener("keydown", cancelOnEscape, true);
    return () => window.removeEventListener("keydown", cancelOnEscape, true);
  }, []);

  //tell the user what deleting this address changes
  const others = addresses.filter((each) => each.id !== address.id);
  const isDeliveryAddress = deliveryAddress && deliveryAddress.id === address.id;
  let note = "This can't be undone.";
  if (others.length === 0) {
    note = "It's your only address, so you'll need to add one before ordering.";
  } else if (isDeliveryAddress) {
    note = `Your delivery address will switch to ${others[0].tag}.`;
  }

  const titleId = `delete-address-${address.id}`;

  return (
    <div
      className="delete-address-confirm"
      role="alertdialog"
      aria-labelledby={titleId}
    >
      <p id={titleId} className="delete-address-title">
        <FaTrashAlt aria-hidden="true" /> Delete the {address.tag} address?
      </p>
      <p className="delete-address-note">{note}</p>
      <div className="delete-address-buttons">
        <button
          type="button"
          ref={cancelRef}
          className="delete-address-cancel"
          onClick={onCancel}
        >
          Keep it
        </button>
        <button
          type="button"
          className="delete-address-confirm-button"
          onClick={onConfirm}
        >
          Delete
        </button>
      </div>
    </div>
  );
}

export default DeleteAddressConfirm;
