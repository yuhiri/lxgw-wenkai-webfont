# @yuhiri/lxgw-wenkai-webfont

[![npm 版本](https://img.shields.io/npm/v/@yuhiri/lxgw-wenkai-webfont?logo=npm)](https://www.npmjs.com/package/@yuhiri/lxgw-wenkai-webfont)

[霞鹜文楷](https://github.com/lxgw/LxgwWenKai) 的非官方完整 WOFF2 字体包，仅供网页使用。
保留 Regular（400）和 Medium（500），不做子集化，不附带 CSS 或运行时依赖。

## 使用

发布后可通过 `pnpm add -D @yuhiri/lxgw-wenkai-webfont` 安装。构建脚本通过包的公开路径读取字体：

```js
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const regular = await readFile(require.resolve("@yuhiri/lxgw-wenkai-webfont/Regular.woff2"));
const medium = await readFile(require.resolve("@yuhiri/lxgw-wenkai-webfont/Medium.woff2"));
```

两份文件包含完整字库。面向浏览器分发时，建议由使用方按实际内容生成子集。

## 本地构建

使用 Node.js 24 或更高版本，以及 `package.json` 指定的 pnpm 版本。

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm verify
pnpm pack --dry-run
```

- `build` 从官方 Release 下载两份 TTF，按 `source.json` 核对 SHA-256 后转为 `dist/*.woff2`。首次构建需要访问 GitHub。
- 原始 TTF 缓存在 `.cache/<版本>/`。重复构建会重新校验缓存，无需联网。若缓存损坏，确认版本和哈希后只移除报错的缓存文件，再运行 `pnpm build`。
- `verify` 在本地检查许可证、版本、字重、字符映射、字形轮廓与字宽。打包前会自动执行，缺少缓存或产物时会失败。
- 打包清单只应包含两份 WOFF2、`OFL.txt`、`source.json`、`package.json` 和 `README.md`。预检不会发布。

## 更新字体

1. 从[上游 Release](https://github.com/lxgw/LxgwWenKai/releases) 选择正式版本。更新 `source.json` 的标签和两份 TTF 的 SHA-256。
2. 核对同一标签下的 `OFL.txt`，保留完整版权声明和许可原文，同步更新 `licenseSha256`。
3. 包版本前两段跟随上游（例如 `v1.530` 对应 `1.530.0`），仅修改打包逻辑时递增末段。
4. 重新构建、校验并检查打包清单。不要提交 `.cache/`、`dist/` 或本地压缩包。

## 许可

字体依照 [SIL Open Font License 1.1 及上游附加授权](./OFL.txt) 分发。
本项目只转换网页字体格式，不提供可安装的桌面字体。公开发布前，请按附加授权向上游作者确认分发平台及保留字体名称的使用条件。
