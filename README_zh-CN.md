# lzvoxd-frontend

[English](./README.md) | [简体中文](./README_zh-CN.md) | [繁體中文](./README_zh-TW.md) | [日本語](./README_ja-JP.md)

**lzvoxd** 的前端 Web 界面，基于 **React 19**、**Vite**、**Tailwind CSS v4** 与 **[Liquid Glass UI](https://liquidglass.onemorethink.dev/llms.txt)**（支持 WebGL2 玻璃折射及无障碍 CSS 降级）构建。

## 特性

- 通过 `config.json` 运行时配置后端地址（`apiUrl`）与站点名称（`siteName`），无需重新构建
- 基于 Liquid Glass UI 的响应式登录页面，兼容减少动态效果与非 WebGL2 环境
- 透明背景 WebP 图标码点图集（按风格/图标包拆分，单张最大 **512×512 px**）
- 沿用 Go 风格包结构与可见性约定（`<pkg>_<Name>`：大写导出、小写内部）
- 提供可移植 POSIX Shell 入口（`scripts/build.sh`、`scripts/test.sh`），兼容 Alpine Linux / musl libc 与 Windows MSYS2

## 目录结构

```text
lzvoxd-frontend/
├── cmd/
│   ├── App.tsx                 # 根应用组件
│   ├── index.css               # Tailwind CSS v4 与背景样式
│   └── main.tsx                # 应用入口
├── i18n/                       # 多语言翻译 JSON（en, zh-CN, zh-TW, ja-JP）
├── internal/
│   ├── assets/                 # WebP 图标图集与背景图片
│   ├── auth/                   # 认证服务（当前登录接口仅返回成功）
│   ├── config/                 # config.json 运行时加载器
│   ├── i18n/                   # 动态 i18n 加载器
│   ├── icon/                   # icon_Sprite 组件与图集坐标清单
│   └── login/                  # login_Page 登录页面组件
├── pkg/
│   └── liquid-glass/           # Liquid Glass UI 组件（可复用包/子模块统一放在 pkg/）
├── scripts/
│   ├── build-icons.mjs         # 从本地 zip 读取 SVG 生成 WebP 图集
│   ├── build.sh                # POSIX 构建入口
│   └── test.sh                 # POSIX 测试与类型检查入口
├── config.json                 # 运行时配置（apiUrl, siteName）
└── AGENTS.md                   # 项目工程规范
```

## 运行时配置

编辑仓库根目录的 `config.json`（开发模式提供为 `/config.json`，构建时复制到 `dist/config.json`）：

```json
{
  "apiUrl": "http://localhost:8080/api",
  "siteName": "lzvoxd"
}
```

| 字段       | 说明                         |
| ---------- | ---------------------------- |
| `apiUrl`   | 后端 API 基础地址。          |
| `siteName` | 页面标题与界面展示的站点名。 |

## 图标码点图集与许可说明

> **重要提示：** 出于许可原因，`fontawesome-7.3.1-chihiro.zip` **不会**提交到 Git 仓库。生成图集后可按需在本地删除该 zip。

如需在本地重新生成图集，请将该 zip 放置于仓库根目录后执行：

```bash
pnpm run icons
```

`scripts/build-icons.mjs` 会直接从压缩包读取所需 SVG（不解压全量文件），并输出：

- 按风格/图标包拆分的透明背景 WebP 图集（单张 **≤ 512×512 px**）：
  - `internal/assets/icons-solid.webp`
  - `internal/assets/icons-regular.webp`
- 坐标清单文件：`internal/icon/icon_manifest.ts`

页面通过 `icon_Sprite` 组件使用 CSS 遮罩/裁切仅渲染大图中的对应图标区域，并跟随 `currentColor` 自动着色。

## 本地开发

```bash
# 安装依赖
pnpm install

# 重新生成 WebP 图标图集（需本地 fontawesome-7.3.1-chihiro.zip）
pnpm run icons

# 启动开发服务器
pnpm run dev

# 构建与检查
./scripts/build.sh
./scripts/test.sh
```

在 Windows 上请通过 **MSYS2** 或 **Git Bash** 执行 `.sh` 脚本。

## 许可证

请参阅 [LICENSE](./LICENSE)。第三方字体图标压缩包不包含在本仓库中。
