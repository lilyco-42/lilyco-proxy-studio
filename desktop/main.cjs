const { app, BrowserWindow, WebContentsView, ipcMain, session, shell, clipboard } = require("electron");
const { join } = require("node:path");
const { PORTAL_ORIGIN, fetchSubscription } = require("./config.cjs");
const { startCore } = require("./core.cjs");
const { allowedNavigation } = require("./navigation.cjs");

const HEADER_HEIGHT = 100;
const PAGES = { home: "/#/home", shop: "/#/shop" };
const PORTAL_TOKEN_SCRIPT = 'localStorage.getItem("lilyco42_wallet_session") ?? sessionStorage.getItem("lilyco42_wallet_session") ?? ""';
const isolated = { contextIsolation: true, nodeIntegration: false, sandbox: true, webviewTag: false };
let running = null;
let operation = null;
let quitting = false;

function protectPortal(contents) {
  function check(event, target) {
    const kind = allowedNavigation(target);
    if (kind === "portal" || kind === "payment") return;
    event.preventDefault();
    if (kind === "download") void shell.openExternal(target).catch(() => {});
  }
  contents.on("will-navigate", (event) => check(event, event.url));
  contents.on("will-redirect", (event) => {
    if (event.isMainFrame) check(event, event.url);
  });
  contents.setWindowOpenHandler(({ url }) => {
    const kind = allowedNavigation(url);
    if (kind === "download") void shell.openExternal(url).catch(() => {});
    if (kind !== "payment" && kind !== "portal") return { action: "deny" };
    return {
      action: "allow",
      overrideBrowserWindowOptions: { width: 840, height: 740, title: "Lilyco Proxy 收银台", webPreferences: isolated },
    };
  });
  contents.on("did-create-window", (window) => protectPortal(window.webContents));
}

async function portalToken(portal) {
  if (allowedNavigation(portal.webContents.getURL()) !== "portal") {
    throw new Error("请先回到「我的订阅」登录。");
  }
  const credentials = await portal.webContents.executeJavaScriptInIsolatedWorld(1001, [{ code: PORTAL_TOKEN_SCRIPT }]);
  if (allowedNavigation(portal.webContents.getURL()) !== "portal") throw new Error("请回到 Lilyco 订阅页。");
  return credentials;
}

async function connect(portal) {
  if (running) return;
  const credentials = await portalToken(portal);
  const subscription = await fetchSubscription(credentials);
  const directory = app.isPackaged ? process.resourcesPath : __dirname;
  const executable = process.platform === "win32" ? "sing-box.exe" : "sing-box";
  running = { ...await startCore(join(directory, "core", executable), subscription), credentials };
  const connection = running;
  void connection.ended.then(() => { if (running === connection) running = null; });
}

async function disconnect() {
  const connection = running;
  if (connection) await connection.close();
  if (running === connection) running = null;
}

function serialize(fn) {
  if (operation) return operation;
  operation = fn().finally(() => { operation = null; });
  return operation;
}

function createWindow() {
  const window = new BrowserWindow({
    title: "Lilyco Proxy",
    width: 1110,
    height: 800,
    minWidth: 680,
    minHeight: 500,
    backgroundColor: "#171b22",
    autoHideMenuBar: true,
    webPreferences: { ...isolated, preload: join(__dirname, "preload.cjs") },
  });
  const portal = new WebContentsView({ webPreferences: { ...isolated, partition: "persist:lilyco-portal" } });
  const portalSession = session.fromPartition("persist:lilyco-portal");
  portalSession.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
  portalSession.setPermissionCheckHandler(() => false);
  portalSession.on("will-download", (event) => event.preventDefault());
  protectPortal(portal.webContents);
  window.contentView.addChildView(portal);
  const layout = () => {
    const [width, height] = window.getContentSize();
    portal.setBounds({ x: 0, y: HEADER_HEIGHT, width, height: Math.max(0, height - HEADER_HEIGHT) });
  };
  window.on("resize", layout);
  window.on("closed", () => portal.webContents.close());
  window.webContents.on("will-navigate", (event) => event.preventDefault());
  window.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  layout();
  void window.loadFile(join(__dirname, "ui", "index.html"));
  void portal.webContents.loadURL(PORTAL_ORIGIN + PAGES.home).catch(() => {});

  function authorized(event) {
    return event.sender === window.webContents && event.senderFrame === window.webContents.mainFrame;
  }
  function state() {
    return { port: running?.port ?? null };
  }
  ipcMain.handle("lilyco:desktop", async (event, action) => {
    if (!authorized(event) || quitting) return { error: "操作不可用。" };
    try {
      if (action === "home" || action === "shop") {
        await portal.webContents.loadURL(PORTAL_ORIGIN + PAGES[action]);
      } else if (action === "connect") {
        await serialize(() => connect(portal));
      } else if (action === "disconnect") {
        await serialize(disconnect);
      } else if (action === "copy" && running) {
        clipboard.writeText(`127.0.0.1:${running.port}`);
      } else if (action === "status" && running && !operation
        && allowedNavigation(portal.webContents.getURL()) === "portal") {
        const connection = running;
        const credentials = await portalToken(portal);
        if (running === connection && credentials !== connection.credentials) await serialize(disconnect);
      }
      return state();
    } catch (error) {
      return { ...state(), error: error instanceof Error ? error.message : "操作失败。" };
    }
  });
}

app.setName("Lilyco Proxy");
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => {
    const window = BrowserWindow.getAllWindows()[0];
    if (window?.isMinimized()) window.restore();
    window?.focus();
  });
  app.whenReady().then(createWindow);
  process.on("SIGTERM", () => app.quit());
  process.on("SIGINT", () => app.quit());
  app.on("window-all-closed", () => app.quit());
  app.on("before-quit", (event) => {
    if (quitting || (!running && !operation)) return;
    event.preventDefault();
    quitting = true;
    void Promise.resolve(operation).catch(() => {}).then(disconnect).finally(() => app.quit());
  });
}
