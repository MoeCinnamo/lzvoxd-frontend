# lzvoxd-frontend

[English](./README.md) | [简体中文](./README_zh-CN.md) | [繁體中文](./README_zh-TW.md) | [日本語](./README_ja-JP.md)

**lzvoxd** のフロントエンド Web インターフェースです。**React 19**、**Vite**、**Tailwind CSS v4**、および **[Liquid Glass UI](https://liquidglass.onemorethink.dev/llms.txt)**（WebGL2 ガラス屈折表現とアクセシブルな CSS フォールバックに対応）で構築されています。

## 特徴

- `config.json` によるランタイム設定（`apiUrl` および `siteName`）。リビルド不要で変更可能
- Liquid Glass UI によるレスポンシブなログイン画面（視覚効果低減設定・非 WebGL2 環境対応）
- 透過背景の WebP アイコンアトラス（スタイル/パック別に分割、最大 **512×512 px**）
- Go スタイルのパッケージ構造・可視性規約（`<pkg>_<Name>`：大文字エクスポート、小文字内部）
- Alpine Linux / musl libc および Windows MSYS2 互換の POSIX シェルスクリプト（`scripts/build.sh`、`scripts/test.sh`）

## ディレクトリ構成

```text
lzvoxd-frontend/
├── cmd/
│   ├── App.tsx                 # ルートアプリコンポーネント
│   ├── index.css               # Tailwind CSS v4 および背景スタイル
│   └── main.tsx                # エントリポイント
├── i18n/                       # 多言語翻訳 JSON（en, zh-CN, zh-TW, ja-JP）
├── internal/
│   ├── assets/                 # WebP アイコンアトラス・背景画像
│   ├── auth/                   # 認証サービス（現在は成功レスポンスを返すモック）
│   ├── config/                 # config.json ランタイムローダー
│   ├── i18n/                   # 動的 i18n ローダー
│   ├── icon/                   # icon_Sprite コンポーネントと座標マニフェスト
│   └── login/                  # login_Page ログイン画面コンポーネント
├── pkg/
│   └── liquid-glass/           # Liquid Glass UI コンポーネント（外部パッケージ・サブモジュールは pkg/ に配置）
├── scripts/
│   ├── build-icons.mjs         # ローカル zip から SVG を抽出し WebP アトラス生成
│   ├── build.sh                # POSIX ビルドエントリポイント
│   └── test.sh                 # POSIX テスト・型チェックエントリポイント
├── config.json                 # ランタイム設定（apiUrl, siteName）
└── AGENTS.md                   # 開発規約
```

## 設定

リポジトリルートの `config.json` を編集します（開発時は `/config.json` として配信され、ビルド時は `dist/config.json` へコピーされます）：

```json
{
  "apiUrl": "http://localhost:8080/api",
  "siteName": "lzvoxd"
}
```

| フィールド | 説明                                               |
| ---------- | -------------------------------------------------- |
| `apiUrl`   | バックエンド API のベース URL。                    |
| `siteName` | ページタイトルおよび UI に表示されるサイト名。     |

## アイコンアトラスとライセンスについて

> **重要:** ライセンス上の理由により、`fontawesome-7.3.1-chihiro.zip` は Git リポジトリにコミット**されません**。アトラス生成後は必要に応じてローカルから削除してください。

ローカルでアトラスを再生成する場合は、zip ファイルをリポジトリルートに配置して以下を実行してください：

```bash
pnpm run icons
```

`scripts/build-icons.mjs` はアーカイブ全体を展開せず必要な SVG のみを読み取り、以下を生成します：

- スタイル/パック別の透過背景 WebP アトラス（各 **≤ 512×512 px**）：
  - `internal/assets/icons-solid.webp`
  - `internal/assets/icons-regular.webp`
- 座標マニフェスト：`internal/icon/icon_manifest.ts`

画面側では `icon_Sprite` コンポーネントが CSS マスク/クリッピングで該当領域のみを表示し、`currentColor` で自動着色します。

## 開発

```bash
# 依存関係のインストール
pnpm install

# WebP アイコンアトラスの再生成（ローカルに fontawesome-7.3.1-chihiro.zip が必要）
pnpm run icons

# 開発サーバー起動
pnpm run dev

# ビルド・検証
./scripts/build.sh
./scripts/test.sh
```

Windows 環境では **MSYS2** または **Git Bash** から `.sh` スクリプトを実行してください。

## ライセンス

[LICENSE](./LICENSE) を参照してください。サードパーティ製アイコンアーカイブは本リポジトリに含まれません。
