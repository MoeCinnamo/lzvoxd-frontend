# lzvoxd-frontend

[English](./README.md) | [简体中文](./README_zh-CN.md) | [繁體中文](./README_zh-TW.md) | [日本語](./README_ja-JP.md)

**lzvoxd** 的前端 Web 介面，基於 **React 19**、**Vite**、**Tailwind CSS v4** 與 **[Liquid Glass UI](https://liquidglass.onemorethink.dev/llms.txt)**（支援 WebGL2 玻璃折射及無障礙 CSS 降級）建構。

## 特性

- 透過 `config.json` 執行時設定後端位址（`apiUrl`）與站點名稱（`siteName`），無需重新建構
- 基於 Liquid Glass UI 的響應式登入頁面，相容減少動態效果與非 WebGL2 環境
- 透明背景 WebP 圖示碼點圖集（依風格/圖示包拆分，單張最大 **512×512 px**）
- 沿用 Go 風格套件結構與可見性約定（`<pkg>_<Name>`：大寫匯出、小寫內部）
- 提供可攜式 POSIX Shell 入口（`scripts/build.sh`、`scripts/test.sh`），相容 Alpine Linux / musl libc 與 Windows MSYS2

## 目錄結構

```text
lzvoxd-frontend/
├── cmd/
│   ├── App.tsx                 # 根應用元件
│   ├── index.css               # Tailwind CSS v4 與背景樣式
│   └── main.tsx                # 應用入口
├── i18n/                       # 多語言翻譯 JSON（en, zh-CN, zh-TW, ja-JP）
├── internal/
│   ├── assets/                 # WebP 圖示圖集與背景圖片
│   ├── auth/                   # 認證服務（目前登入介面僅回傳成功）
│   ├── config/                 # config.json 執行時載入器
│   ├── i18n/                   # 動態 i18n 載入器
│   ├── icon/                   # icon_Sprite 元件與圖集座標清單
│   └── login/                  # login_Page 登入頁面元件
├── pkg/
│   └── liquid-glass/           # Liquid Glass UI 元件（可重用套件/子模組統一放在 pkg/）
├── scripts/
│   ├── build-icons.mjs         # 從本地 zip 讀取 SVG 產生 WebP 圖集
│   ├── build.sh                # POSIX 建構入口
│   └── test.sh                 # POSIX 測試與型別檢查入口
├── config.json                 # 執行時設定（apiUrl, siteName）
└── AGENTS.md                   # 專案工程規範
```

## 執行時設定

編輯儲存庫根目錄的 `config.json`（開發模式提供為 `/config.json`，建構時複製到 `dist/config.json`）：

```json
{
  "apiUrl": "http://localhost:8080/api",
  "siteName": "lzvoxd"
}
```

| 欄位       | 說明                         |
| ---------- | ---------------------------- |
| `apiUrl`   | 後端 API 基礎位址。          |
| `siteName` | 頁面標題與介面顯示的站點名。 |

## 圖示碼點圖集與授權說明

> **重要提示：** 出於授權原因，`fontawesome-7.3.1-chihiro.zip` **不會**提交至 Git 儲存庫。產生圖集後可按需在本地刪除該 zip。

如需在本地重新產生圖集，請將該 zip 放置於儲存庫根目錄後執行：

```bash
pnpm run icons
```

`scripts/build-icons.mjs` 會直接從壓縮檔讀取所需 SVG（不解壓全量檔案），並輸出：

- 依風格/圖示包拆分的透明背景 WebP 圖集（單張 **≤ 512×512 px**）：
  - `internal/assets/icons-solid.webp`
  - `internal/assets/icons-regular.webp`
- 座標清單檔案：`internal/icon/icon_manifest.ts`

頁面透過 `icon_Sprite` 元件使用 CSS 遮罩/裁切僅渲染大圖中的對應圖示區域，並跟隨 `currentColor` 自動著色。

## 本地開發

```bash
# 安裝相依套件
pnpm install

# 重新產生 WebP 圖示圖集（需本地 fontawesome-7.3.1-chihiro.zip）
pnpm run icons

# 啟動開發伺服器
pnpm run dev

# 建構與檢查
./scripts/build.sh
./scripts/test.sh
```

在 Windows 上請透過 **MSYS2** 或 **Git Bash** 執行 `.sh` 腳本。

## 授權條款

請參閱 [LICENSE](./LICENSE)。第三方字型圖示壓縮檔不包含於本儲存庫中。
