import { useEffect, useRef, useState } from "react";
import Cookies from "js-cookie";
import { FiCamera, FiUpload, FiTrash2 } from "react-icons/fi";
import { API_URL } from "../../config";
import { readServerError } from "../../serverError";
import UserAvatar from "../UserAvatar";
import "./ProfilePhoto.scss";

//photos are cropped to a square and shrunk to this size before upload, so
//they stay small enough to keep in the database (about 30-60kb)
const PHOTO_SIZE = 320;
const MAX_FILE_BYTES = 15 * 1024 * 1024;

//an uploaded photo is stored as a data: address; a Google photo is a link
export const isUploadedPhoto = (picture) =>
  typeof picture === "string" && picture.startsWith("data:");

//reads an image file and returns a square JPEG data address
const resizePhoto = (file) =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const side = Math.min(image.naturalWidth, image.naturalHeight);
      const canvas = document.createElement("canvas");
      canvas.width = PHOTO_SIZE;
      canvas.height = PHOTO_SIZE;
      const context = canvas.getContext("2d");
      //white behind transparent PNGs, since JPEG has no transparency
      context.fillStyle = "#fff";
      context.fillRect(0, 0, PHOTO_SIZE, PHOTO_SIZE);
      //the centre square of the photo
      context.drawImage(
        image,
        (image.naturalWidth - side) / 2,
        (image.naturalHeight - side) / 2,
        side,
        side,
        0,
        0,
        PHOTO_SIZE,
        PHOTO_SIZE
      );
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("That file couldn't be opened as an image. Try a JPG or PNG."));
    };
    image.src = url;
  });

const sendPhoto = async (method, body, onSessionEnded) => {
  let response;
  try {
    response = await fetch(`${API_URL}/profile/picture`, {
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
  if (response.status === 401) {
    onSessionEnded();
    throw new Error("");
  }
  if (!response.ok) throw new Error(await readServerError(response));
  return response.json();
};

//the profile avatar with a camera button to upload or remove a photo.
//onSaved gets the updated profile; onMessage shows a note next to it.
function ProfilePhoto({ picture, gender, onSaved, onMessage, onSessionEnded }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef(null);
  const wrapperRef = useRef(null);
  const uploaded = isUploadedPhoto(picture);

  //close the menu on Esc or a click elsewhere
  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (event) => event.key === "Escape" && setMenuOpen(false);
    const onClick = (event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [menuOpen]);

  const chooseFile = () => {
    setMenuOpen(false);
    inputRef.current.click();
  };

  const uploadFile = async (event) => {
    const file = event.target.files && event.target.files[0];
    //let the same file be picked again later
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      onMessage({ type: "error", text: "Choose an image file, like a JPG or PNG." });
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      onMessage({ type: "error", text: "That image is too large. Choose one under 15 MB." });
      return;
    }
    setBusy(true);
    onMessage(null);
    try {
      const photo = await resizePhoto(file);
      const { profile } = await sendPhoto("PUT", { picture: photo }, onSessionEnded);
      onSaved(profile);
      onMessage({ type: "success", text: "Your profile photo is updated." });
    } catch (error) {
      if (error.message) onMessage({ type: "error", text: error.message });
    } finally {
      setBusy(false);
    }
  };

  const removePhoto = async () => {
    setMenuOpen(false);
    setBusy(true);
    onMessage(null);
    try {
      const { profile } = await sendPhoto("DELETE", undefined, onSessionEnded);
      onSaved(profile);
      onMessage({ type: "success", text: "Your profile photo is removed." });
    } catch (error) {
      if (error.message) onMessage({ type: "error", text: error.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      ref={wrapperRef}
      className={`profile-photo ${busy ? "busy" : ""}`}
      aria-busy={busy}
    >
      <UserAvatar
        picture={picture}
        gender={gender}
        size={96}
        className="profile-avatar-icon"
      />
      {busy && <span className="profile-photo-spinner" aria-hidden="true" />}
      <button
        type="button"
        className="profile-photo-button"
        onClick={() => (uploaded ? setMenuOpen(!menuOpen) : chooseFile())}
        disabled={busy}
        aria-label={uploaded ? "Change or remove profile photo" : "Upload profile photo"}
        aria-haspopup={uploaded ? "menu" : undefined}
        aria-expanded={uploaded ? menuOpen : undefined}
        title={uploaded ? "Change photo" : "Upload photo"}
      >
        <FiCamera aria-hidden="true" />
      </button>
      {menuOpen && (
        <div className="profile-photo-menu" role="menu">
          <button type="button" role="menuitem" onClick={chooseFile}>
            <FiUpload aria-hidden="true" /> Upload new photo
          </button>
          <button
            type="button"
            role="menuitem"
            className="danger"
            onClick={removePhoto}
          >
            <FiTrash2 aria-hidden="true" /> Remove photo
          </button>
        </div>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/png, image/jpeg, image/webp, image/*"
        className="profile-photo-input"
        onChange={uploadFile}
        tabIndex={-1}
        aria-hidden="true"
      />
    </div>
  );
}

export default ProfilePhoto;
