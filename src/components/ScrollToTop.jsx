import { useEffect } from "react";
import { useLocation } from "react-router-dom";

// ScrollToTop scrolls the page to the top when the route changes,
// or smoothly scrolls to a section if a hash like #how-it-works is clicked.
export default function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    // If the URL has an anchor like #how-it-works, scroll to that element
    if (hash) {
      const element = document.getElementById(hash.replace("#", ""));
      if (element) {
        element.scrollIntoView({ behavior: "smooth" });
        return;
      }
    }

    // Otherwise, scroll back to the top of the new page
    window.scrollTo(0, 0);
  }, [pathname, hash]);

  return null;
}
