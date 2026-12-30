import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { create } from "fontkitten";
import wawoff2 from "wawoff2";
import pkg from "../package.json" with { type: "json" };
import source from "../source.json" with { type: "json" };
import { checkDigest, fonts, readSource } from "./source.js";

function checkGlyphs(original, restored, name, count) {
  // fontkitten 会缓存访问过的路径。分批创建字体对象，避免同时保留近十万个字形。
  const batchSize = 1024;
  for (let start = 0; start < count; start += batchSize) {
    const before = create(original);
    const after = create(restored);
    for (let id = start; id < Math.min(start + batchSize, count); id++) {
      const expected = before.getGlyph(id);
      const actual = after.getGlyph(id);
      assert.equal(actual.advanceWidth, expected.advanceWidth, `${name} 字形 ${id} 字宽不同`);
      assert.equal(actual.path.toSVG(), expected.path.toSVG(), `${name} 字形 ${id} 轮廓不同`);
    }
  }
}

async function verify(font) {
  const original = await readSource(font);
  const compressed = await readFile(font.output);
  assert.equal(compressed.toString("ascii", 0, 4), "wOF2", `${font.output} 不是 WOFF2`);

  // WOFF2 解压后可能重新排列字表，不能直接比较两个 TTF 的文件哈希。
  const restored = Buffer.from(await wawoff2.decompress(compressed));
  const before = create(original);
  const after = create(restored);
  assert.equal(before.version.split(";")[0], `Version ${source.version.slice(1)}`, "上游版本不匹配");
  // 文楷 Medium 的传统子族名同样是 Regular，实际字重以 OS/2 表为准。
  assert.equal(after["OS/2"].usWeightClass, font.weight, `${font.output} 字重错误`);
  for (const key of ["version", "postscriptName", "unitsPerEm", "ascent", "descent", "numGlyphs"]) {
    assert.equal(after[key], before[key], `${font.output} 的 ${key} 不一致`);
  }

  const points = before.characterSet;
  assert.deepEqual(after.characterSet, points, `${font.output} 字符集不一致`);
  for (const point of points) {
    const expected = before.glyphForCodePoint(point).id;
    const actual = after.glyphForCodePoint(point).id;
    assert.equal(actual, expected, `${font.output} U+${point.toString(16)} 字形映射不同`);
  }

  // 有些字形只能通过排版替换访问，单独遍历字符集会漏掉它们。
  checkGlyphs(original, restored, font.output, before.numGlyphs);
  console.log(`${font.style} (${font.weight})：${points.length} 个码点，${before.numGlyphs} 个字形通过校验`);
}

// npm 版本前两段跟随上游，末段留给打包修复。
assert.equal(`v${pkg.version.split(".").slice(0, 2).join(".")}`, source.version, "包版本与上游不一致");
checkDigest("OFL.txt", await readFile("OFL.txt"), source.licenseSha256);
for (const font of fonts) {
  try {
    await verify(font);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    throw new Error(`缺少 ${error.path}，请先运行 pnpm build`);
  }
}
