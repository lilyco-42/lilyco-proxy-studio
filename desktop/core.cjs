const { spawn } = require("node:child_process");
const { access, mkdtemp, rm, writeFile } = require("node:fs/promises");
const { createConnection, createServer } = require("node:net");
const { join } = require("node:path");
const { tmpdir } = require("node:os");
const { setTimeout: delay } = require("node:timers/promises");
const { buildConfig } = require("./config.cjs");

function freePort() {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close((error) => error ? reject(error) : resolve(port));
    });
  });
}

function acceptsConnections(port) {
  return new Promise((resolve) => {
    const socket = createConnection({ host: "127.0.0.1", port });
    const finish = (ready) => { socket.destroy(); resolve(ready); };
    socket.once("connect", () => finish(true));
    socket.once("error", () => finish(false));
    socket.setTimeout(250, () => finish(false));
  });
}

async function endProcess(child, ended) {
  if (child.exitCode !== null || child.signalCode !== null || !child.pid) return;
  child.kill("SIGTERM");
  const exited = await Promise.race([ended.then(() => true), delay(2500).then(() => false)]);
  if (!exited) {
    child.kill("SIGKILL");
    await ended;
  }
}

async function startCore(binary, subscription) {
  await access(binary).catch(() => { throw new Error("安装包缺少代理内核，请重新下载 Lilyco Proxy。"); });
  const port = await freePort();
  const directory = await mkdtemp(join(tmpdir(), "lilyco-core-"));
  const configFile = join(directory, "config.json");
  let child;
  let ended;
  try {
    await writeFile(configFile, JSON.stringify(buildConfig(subscription, port)), { mode: 0o600 });
    child = spawn(binary, ["run", "-c", configFile], { cwd: directory, stdio: "ignore" });
    let stopped = false;
    ended = new Promise((resolve) => {
      child.once("close", () => { stopped = true; resolve(); });
      child.once("error", () => { stopped = true; resolve(); });
    });
    for (let attempt = 0; attempt < 40 && !stopped; attempt += 1) {
      if (await acceptsConnections(port) && !stopped) {
        void ended.then(() => rm(directory, { recursive: true, force: true })).catch(() => {});
        return { port, ended, close: () => endProcess(child, ended) };
      }
      await delay(75);
    }
    throw new Error("代理内核未能启动，请刷新订阅后重试。");
  } catch (error) {
    if (child) await endProcess(child, ended);
    await rm(directory, { recursive: true, force: true });
    throw error;
  }
}

module.exports = { startCore };
