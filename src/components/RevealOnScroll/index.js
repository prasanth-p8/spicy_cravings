import { useEffect } from "react";

const REVEAL_SELECTOR = ".reveal, .reveal-left, .reveal-right, .reveal-zoom";

//adds "is-visible" to reveal elements as they scroll into view, including
//elements rendered later by route changes or API responses
function RevealOnScroll() {
  useEffect(() => {
    if (!("IntersectionObserver" in window)) {
      document
        .querySelectorAll(REVEAL_SELECTOR)
        .forEach((el) => el.classList.add("is-visible"));
      return undefined;
    }

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            intersectionObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );

    const observeNewElements = () => {
      document.querySelectorAll(REVEAL_SELECTOR).forEach((el) => {
        if (!el.classList.contains("is-visible") && !el.dataset.revealWatched) {
          el.dataset.revealWatched = "true";
          intersectionObserver.observe(el);
        }
      });
    };

    let frame = null;
    const mutationObserver = new MutationObserver(() => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = null;
        observeNewElements();
      });
    });

    observeNewElements();
    mutationObserver.observe(document.body, { childList: true, subtree: true });

    return () => {
      intersectionObserver.disconnect();
      mutationObserver.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return null;
}

export default RevealOnScroll;
