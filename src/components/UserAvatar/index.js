import { useEffect, useState } from "react";

const FEMALE_AVATAR =
  "https://res.cloudinary.com/dlefoxknm/image/upload/v1722360484/woman_1_nwpblz.png";
const DEFAULT_AVATAR =
  "https://res.cloudinary.com/dlefoxknm/image/upload/v1722360484/boy_1_oxbcrg.png";

// Google photo links end in "=s96-c" (96px, cropped). Ask for the size shown,
// doubled for sharp screens.
const sizedGooglePhoto = (picture, size) =>
  /=s\d+-c$/.test(picture)
    ? picture.replace(/=s\d+-c$/, `=s${size * 2}-c`)
    : picture;

// The user's Google profile photo when they signed in with Google, otherwise
// the site's avatar for their gender. Falls back if the photo fails to load.
function UserAvatar({ picture, gender, size = 96, className = "" }) {
  const fallback = gender === "female" ? FEMALE_AVATAR : DEFAULT_AVATAR;
  const [photoFailed, setPhotoFailed] = useState(false);

  useEffect(() => setPhotoFailed(false), [picture]);

  const usePhoto = Boolean(picture) && !photoFailed;

  return (
    <img
      src={usePhoto ? sizedGooglePhoto(picture, size) : fallback}
      alt="avatar-icon"
      className={`user-avatar ${className}`}
      // Google's image server can refuse requests that send a referrer.
      referrerPolicy={usePhoto ? "no-referrer" : undefined}
      onError={usePhoto ? () => setPhotoFailed(true) : undefined}
    />
  );
}

export default UserAvatar;
