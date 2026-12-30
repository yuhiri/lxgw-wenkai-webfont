import { hash } from "node:crypto";
import { readFile } from "node:fs/promises";
import source from "../source.json" with { type: "json" };

export const cache = `.cache/${source.version}`;

// 只构建这两个字重，避免上游新增的文件意外进入发布包。
export const fonts = [
  { style: "Regular", weight: 400 },
  { style: "Medium", weight: 500 },
].map(({ style, weight }) => {
  const name = `LXGWWenKai-${style}.ttf`;
  return {
    style,
    weight,
    name,
    url: `https://github.com/${source.repository}/releases/download/${source.version}/${name}`,
    input: `${cache}/${name}`,
    output: `dist/${style}.woff2`,
    sha256: source.files[name],
  };
});

/** 下载和复用缓存时都要核对固定的上游校验值，不信任仅凭文件名命中的缓存。 */
export function checkDigest(name, bytes, expected) {
  const actual = hash("sha256", bytes);
  if (actual !== expected) {
    throw new Error(`${name} SHA-256 不匹配：期望 ${expected}，实际 ${actual}`);
  }
}

/** 缓存不存在时交给构建脚本下载；校验失败时不覆盖本地文件。 */
export async function readSource(font) {
  const bytes = await readFile(font.input);
  checkDigest(font.input, bytes, font.sha256);
  return bytes;
}
