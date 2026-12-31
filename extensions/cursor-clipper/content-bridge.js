(async function () {
  const STORAGE_KEY = "lilyco_clipper_payload";
  try {
    const res = await chrome.storage.local.get(STORAGE_KEY);
    const payload = res && res[STORAGE_KEY];
    if (!payload || !payload.dataUrl) return;
    if (Date.now() - Number(payload.ts || 0) > 120000) {
      await chrome.storage.local.remove(STORAGE_KEY);
      return;
    }
    const deliver = () => {
      window.postMessage(
        {
          type: "LILYCO_CLIPPER_REF",
          dataUrl: payload.dataUrl,
          title: payload.title || "",
          pageUrl: payload.pageUrl || "",
        },
        window.location.origin,
      );
    };
    deliver();
    setTimeout(deliver, 450);
    setTimeout(() => chrome.storage.local.remove(STORAGE_KEY), 1200);
  } catch {}
})();
