const state = document.querySelector("#state");
const connection = document.querySelector("#connection");
const copy = document.querySelector("#copy");
let busy = false;
let previousPort = null;

function render(result, action) {
  previousPort = result.port ?? null;
  connection.dataset.action = result.port ? "disconnect" : "connect";
  connection.textContent = result.port ? "断开代理" : "连接代理";
  copy.hidden = !result.port;
  state.textContent = result.error ?? (result.port
    ? `${action === "copy" ? "已复制 · " : ""}HTTP / SOCKS5 · 127.0.0.1:${result.port}`
    : "登录 Lilyco 账户后可连接代理");
}

document.querySelector("header").addEventListener("click", async (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button || busy) return;
  busy = true;
  button.disabled = true;
  const action = button.dataset.action;
  try {
    render(await window.lilyco.run(action), action);
  } finally {
    busy = false;
    button.disabled = false;
  }
});

window.setInterval(async () => {
  if (busy) return;
  const current = await window.lilyco.run("status").catch(() => null);
  if (!busy && current && !current.error && current.port !== previousPort) render(current, "status");
}, 2000);
