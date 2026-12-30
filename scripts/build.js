import { mkdir, writeFile } from "node:fs/promises";
import wawoff2 from "wawoff2";
import { cache, checkDigest, fonts, readSource } from "./source.js";

async function loadSource(font) {
  try {
    return await readSource(font);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }

  console.log(`下载 ${font.url}`);
  // 单个 TTF 约 25 MiB，给慢速网络留出两分钟，避免请求无限挂起。
  const response = await fetch(font.url, { signal: AbortSignal.timeout(120_000) });
  if (!response.ok) throw new Error(`${font.name} 下载失败：HTTP ${response.status}`);

  const bytes = Buffer.from(await response.arrayBuffer());
  checkDigest(font.name, bytes, font.sha256);
  await writeFile(font.input, bytes);
  return bytes;
}

await mkdir(cache, { recursive: true });
await mkdir("dist", { recursive: true });

// 顺序转换两个字重，避免同时在 WASM 中保留两份完整字库。
for (const font of fonts) {
  const ttf = await loadSource(font);
  const woff2 = await wawoff2.compress(ttf);
  await writeFile(font.output, woff2);
  console.log(`${font.output}：${ttf.byteLength} → ${woff2.byteLength} B`);
}
