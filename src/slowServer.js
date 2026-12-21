import { useEffect, useState } from "react";

//the backend sleeps when nobody has used it for a while (Render's free plan)
//and takes up to a minute to wake. After a few seconds of waiting, pages
//say so instead of looking stuck.
export const SLOW_SERVER_NOTE =
  "The kitchen is waking up. The first visit after a quiet spell can take up to a minute.";

//true once `active` has stayed true for `delay` milliseconds
export const useSlowNotice = (active = true, delay = 6000) => {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!active) {
      setSlow(false);
      return undefined;
    }
    const timer = setTimeout(() => setSlow(true), delay);
    return () => clearTimeout(timer);
  }, [active, delay]);
  return slow;
};
