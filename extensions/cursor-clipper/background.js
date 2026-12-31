const STUDIO_URL = "https://lilyco42.top/tools/?tool=cursor&view=ai&from=clipper";
const STORAGE_KEY = "lilyco_clipper_payload";

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: "lilyco-clip-image",
      title: "用 Lilyco 把这张图做成动态鼠标皮肤",
      contexts: ["image"],
    });
    chrome.contextMenus.create({
      id: "lilyco-clip-region",
      title: "Lilyco：框选当前网页区域做鼠标皮肤",
      contexts: ["page", "selection"],
    });
  });
});

function cleanCharacterHint(rawTitle) {
  return String(rawTitle || "")
    .replace(/\s*[-–—|·]\s*(萌娘百科|维基百科|Wikipedia|Moegirlpedia|Bangumi|Safebooru|Danbooru|bilibili|哔哩哔哩|小红书).*$/i, "")
    .replace(/[《》【】\[\]()（）]/g, " ")
    .trim()
    .slice(0, 40);
}

async function openStudioWithPayload(dataUrl, title, pageUrl) {
  await chrome.storage.local.set({
    [STORAGE_KEY]: {
      dataUrl,
      title: cleanCharacterHint(title),
      pageUrl: pageUrl || "",
      ts: Date.now(),
    },
  });
  await chrome.tabs.create({ url: STUDIO_URL });
}

function arrayBufferToBase64(buf) {
  const bytes = new Uint8Array(buf);
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

async function captureVisibleForTab(tab) {
  const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, { format: "png" });
  await openStudioWithPayload(dataUrl, tab.title || "网页截图", tab.url || "");
}

async function startRegionSnipOnTab(tab) {
  if (!tab || !tab.id) return;
  const screenshotDataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, { format: "png" });
  await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    files: ["snipper.js"],
  });
  await chrome.tabs.sendMessage(tab.id, {
    type: "LILYCO_START_SNIP",
    screenshotDataUrl,
    pageTitle: tab.title || "",
    pageUrl: tab.url || "",
  });
}

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  try {
    if (info.menuItemId === "lilyco-clip-region" && tab) {
      await startRegionSnipOnTab(tab);
      return;
    }
    if (info.menuItemId === "lilyco-clip-image" && info.srcUrl) {
      if (info.srcUrl.startsWith("data:image/")) {
        await openStudioWithPayload(info.srcUrl, tab?.title || "参考图", tab?.url || "");
        return;
      }
      const resp = await fetch(info.srcUrl);
      if (!resp.ok) throw new Error("HTTP " + resp.status);
      const ct = resp.headers.get("content-type") || "image/png";
      const mime = ct.split(";")[0].trim() || "image/png";
      const b64 = arrayBufferToBase64(await resp.arrayBuffer());
      await openStudioWithPayload(`data:${mime};base64,${b64}`, tab?.title || "参考图", tab?.url || "");
    }
  } catch (err) {
    // Fallback: capture visible tab if remote image blocks CORS/hotlink
    if (tab) {
      try {
        await startRegionSnipOnTab(tab);
      } catch {}
    }
  }
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  (async () => {
    if (msg?.type === "POPUP_SNIP_REGION") {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab) return sendResponse({ ok: false, error: "无活动标签页" });
      await startRegionSnipOnTab(tab);
      return sendResponse({ ok: true });
    }
    if (msg?.type === "POPUP_CAPTURE_FULL") {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab) return sendResponse({ ok: false, error: "无活动标签页" });
      await captureVisibleForTab(tab);
      return sendResponse({ ok: true });
    }
    if (msg?.type === "SNIP_RESULT" && msg.dataUrl) {
      await openStudioWithPayload(msg.dataUrl, msg.pageTitle || "网页框选参考图", msg.pageUrl || "");
      return sendResponse({ ok: true });
    }
    sendResponse({ ok: false });
  })().catch((e) => sendResponse({ ok: false, error: String(e?.message || e) }));
  return true;
});
