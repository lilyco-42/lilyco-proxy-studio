(function () {
  if (window.__lilycoSnipperLoaded) return;
  window.__lilycoSnipperLoaded = true;

  chrome.runtime.onMessage.addListener((msg) => {
    if (msg?.type !== "LILYCO_START_SNIP" || !msg.screenshotDataUrl) return;
    launchOverlay(msg.screenshotDataUrl, msg.pageTitle || document.title, msg.pageUrl || location.href);
  });

  function launchOverlay(screenshotDataUrl, pageTitle, pageUrl) {
    const old = document.getElementById("__lilyco_snip_root");
    if (old) old.remove();

    const root = document.createElement("div");
    root.id = "__lilyco_snip_root";
    Object.assign(root.style, {
      position: "fixed",
      inset: "0",
      zIndex: "2147483647",
      background: "rgba(15, 23, 42, 0.42)",
      cursor: "crosshair",
      userSelect: "none",
    });

    const tip = document.createElement("div");
    tip.textContent = "拖动鼠标框选角色立绘或宠物区域 → 自动送入 Lilyco 生成鼠标皮肤（按 ESC 取消）";
    Object.assign(tip.style, {
      position: "fixed",
      top: "18px",
      left: "50%",
      transform: "translateX(-50%)",
      padding: "9px 16px",
      borderRadius: "999px",
      background: "#111318",
      color: "#fff",
      font: "700 13px/1.4 system-ui, -apple-system, sans-serif",
      border: "1px solid rgba(251, 146, 60, 0.65)",
      boxShadow: "0 10px 30px rgba(0,0,0,.35)",
      pointerEvents: "none",
    });

    const box = document.createElement("div");
    Object.assign(box.style, {
      position: "fixed",
      border: "2px solid #fb923c",
      background: "rgba(251, 146, 60, 0.14)",
      boxShadow: "0 0 0 9999px rgba(15, 23, 42, 0.35)",
      display: "none",
      pointerEvents: "none",
    });

    const dim = document.createElement("span");
    Object.assign(dim.style, {
      position: "absolute",
      right: "0",
      bottom: "-24px",
      padding: "2px 7px",
      borderRadius: "6px",
      background: "#ea580c",
      color: "#fff",
      font: "700 11px/1.3 ui-monospace, monospace",
      whiteSpace: "nowrap",
    });
    box.appendChild(dim);
    root.appendChild(box);
    root.appendChild(tip);
    document.documentElement.appendChild(root);

    let sx = 0, sy = 0, active = false;

    const cleanup = () => {
      window.removeEventListener("keydown", onKey);
      root.remove();
    };
    const onKey = (e) => {
      if (e.key === "Escape") cleanup();
    };
    window.addEventListener("keydown", onKey);

    root.addEventListener("mousedown", (e) => {
      if (e.button !== 0) return;
      active = true;
      sx = e.clientX;
      sy = e.clientY;
      box.style.display = "block";
      box.style.left = sx + "px";
      box.style.top = sy + "px";
      box.style.width = "0px";
      box.style.height = "0px";
    });

    root.addEventListener("mousemove", (e) => {
      if (!active) return;
      const x = Math.min(sx, e.clientX);
      const y = Math.min(sy, e.clientY);
      const w = Math.abs(e.clientX - sx);
      const h = Math.abs(e.clientY - sy);
      box.style.left = x + "px";
      box.style.top = y + "px";
      box.style.width = w + "px";
      box.style.height = h + "px";
      dim.textContent = `${Math.round(w)} × ${Math.round(h)}`;
    });

    root.addEventListener("mouseup", (e) => {
      if (!active) return;
      active = false;
      const x = Math.min(sx, e.clientX);
      const y = Math.min(sy, e.clientY);
      const w = Math.abs(e.clientX - sx);
      const h = Math.abs(e.clientY - sy);
      cleanup();
      if (w < 16 || h < 16) return;

      const img = new Image();
      img.onload = () => {
        const dprX = img.naturalWidth / Math.max(1, window.innerWidth);
        const dprY = img.naturalHeight / Math.max(1, window.innerHeight);
        const cw = Math.max(1, Math.round(w * dprX));
        const ch = Math.max(1, Math.round(h * dprY));
        const cv = document.createElement("canvas");
        cv.width = cw;
        cv.height = ch;
        cv.getContext("2d").drawImage(img, Math.round(x * dprX), Math.round(y * dprY), cw, ch, 0, 0, cw, ch);
        chrome.runtime.sendMessage({
          type: "SNIP_RESULT",
          dataUrl: cv.toDataURL("image/png"),
          pageTitle,
          pageUrl,
        });
      };
      img.src = screenshotDataUrl;
    });
  }
})();
