import { Suspense, lazy, useState } from "react";
import { createRoot } from "react-dom/client";
import { usePreferences } from "./preferences";
import { PortalMoji } from "./PortalMoji";
import "./iris/iris.css";

type PortalStyle = "moji" | "night";

const STORAGE_KEY = "lyco.portalStyle";

const PortalNight = lazy(() =>
  import("./PortalNight").then((m) => ({ default: m.PortalNight })),
);

function readInitialStyle(): PortalStyle {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "night" || saved === "moji") return saved;
  } catch {
    /* private browser */
  }
  return "moji";
}

function Portal() {
  const state = usePreferences();
  const [style, setStyle] = useState<PortalStyle>(readInitialStyle);

  const chooseStyle = (next: PortalStyle) => {
    setStyle(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* private browser */
    }
  };

  if (style === "night") {
    return (
      <Suspense fallback={<PortalMoji state={state} onStyle={() => chooseStyle("moji")} />}>
        <PortalNight state={state} onStyle={() => chooseStyle("moji")} />
      </Suspense>
    );
  }

  return <PortalMoji state={state} onStyle={() => chooseStyle("night")} />;
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Portal />);
