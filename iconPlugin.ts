import { readFileSync } from "node:fs";

// Le icone PNG vivono nel repository come testo base64 e vengono
// decodificate durante la build.
export function sakuraIcons() {
  return {
    name: "sakura-icons",
    generateBundle(this: { emitFile: (f: object) => void }) {
      for (const name of ["sakura-su-64.png", "sakura-su-192.png", "sakura-su-512.png", "sakura-su-maskable.png", "community-banner.jpg", "ost-banner.jpg"]) {
        const source = Buffer.from(readFileSync(`icons/${name}.b64`, "utf8").trim(), "base64");
        this.emitFile({ type: "asset", fileName: name, source });
      }
    },
  };
}
