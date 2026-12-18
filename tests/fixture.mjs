import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { setTimeout as pause } from "node:timers/promises";
export async function start(port) {
  const url = "http://127.0.0.1:" + port;
  const folder = "test-results/" + Date.now();
  mkdirSync(folder, { recursive: true });
  const child = spawn(process.execPath, ["dist/server.mjs"], {
    env: {
      ...process.env,
      DATA_DIR: folder,
      HOST: "127.0.0.1",
      PORT: String(port),
    },
    stdio: "inherit",
    windowsHide: true,
  });
  const stop = () => {
    if (child.exitCode === null) child.kill();
  };
  process.on("exit", stop);
  for (let i = 0; i < 80; i++) {
    await pause(100);
    if (child.exitCode !== null) throw Error("test server failed");
    try {
      if ((await fetch(url + "/health")).ok) return { url, stop, folder };
    } catch {}
  }
  throw Error("timeout starting test server");
}
