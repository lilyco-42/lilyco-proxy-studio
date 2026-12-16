import { resourcesCatalog } from "./resources";

export function logoutApplications(): Promise<string[]> {
  return Promise.all(resourcesCatalog.items.map(item => new Promise<string>((resolve) => {
    const frame = document.createElement("iframe");
    const origin = new URL(item.href).origin;
    const nonce = crypto.randomUUID();
    frame.hidden = true;
    frame.title = item.name + "退出登录";
    frame.referrerPolicy = "no-referrer";
    const timer = window.setTimeout(() => finish(false), 8000);
    function finish(ok: boolean) {
      window.clearTimeout(timer);
      window.removeEventListener("message", receive);
      frame.remove();
      resolve(ok ? "" : item.name);
    }
    function receive(event: MessageEvent) {
      if (event.source !== frame.contentWindow || event.origin !== origin ||
          event.data?.type !== "lilyco:logout:result" || event.data.nonce !== nonce) return;
      finish(event.data.ok === true);
    }
    window.addEventListener("message", receive);
    frame.onload = () => frame.contentWindow?.postMessage({type:"lilyco:logout", nonce}, origin);
    frame.src = new URL(item.logout_page, origin).href;
    document.body.append(frame);
  }))).then(results => results.filter(Boolean));
}
