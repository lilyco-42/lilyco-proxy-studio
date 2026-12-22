import { useEffect } from "react";
import { createRoot } from "react-dom/client";
import { usePreferences } from "./preferences";
import { PortalMoji } from "./PortalMoji";
import "./iris/iris.css";

function Portal() {
  const state = usePreferences();

  useEffect(() => {
    try {
      localStorage.removeItem("lyco.portalStyle");
    } catch {
      /* private browser */
    }
  }, []);

  return <PortalMoji state={state} />;
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Portal />);
