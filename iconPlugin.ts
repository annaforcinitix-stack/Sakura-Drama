import { readFileSync } from "node:fs";
import type { Plugin } from "vite";

const assets = ["sakura-su-64.png", "sakura-su-192.png", "sakura-su-512.png", "sakura-su-maskable.png", "community-banner.jpg", "ost-banner.jpg"];

function readAsset(name: string) {
  return Buffer.from(readFileSync(`icons/${name}.b64`, "utf8").trim(), "base64");
}

export function sakuraIcons(): Plugin {
  return {
    name: "sakura-icons",
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const name = request.url?.split("?")[0]?.slice(1);
        if (!name || !assets.includes(name)) return next();
        response.setHeader("Content-Type", name.endsWith(".jpg") ? "image/jpeg" : "image/png");
        response.end(readAsset(name));
      });
    },
    generateBundle() {
      for (const name of assets) {
        this.emitFile({ type: "asset", fileName: name, source: readAsset(name) });
      }
    },
  };
}
