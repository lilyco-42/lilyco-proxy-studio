const errEl = document.getElementById("err");

document.getElementById("btnRegion").onclick = () => {
  errEl.textContent = "";
  chrome.runtime.sendMessage({ type: "POPUP_SNIP_REGION" }, (res) => {
    if (res && res.ok) window.close();
    else errEl.textContent = (res && res.error) || "当前系统页面不支持截图，请先打开普通网页（如萌娘百科/B站）";
  });
};

document.getElementById("btnFull").onclick = () => {
  errEl.textContent = "";
  chrome.runtime.sendMessage({ type: "POPUP_CAPTURE_FULL" }, (res) => {
    if (res && res.ok) window.close();
    else errEl.textContent = (res && res.error) || "当前页面不支持整页截图";
  });
};
