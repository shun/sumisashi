# Sumisashi

![Sumisashi — スクリーンショット注釈ツール](docs/images/sumisashi-eyecatch.png)

Sumisashi（墨さし）は、スクリーンショットへ素早く注釈を加える
Windows、macOS、Linux向けデスクトップアプリです。画像を貼り付け、囲みや
矢印、文字を加えて、そのままPNGとしてコピーまたは保存できます。

名前は、線を引き、記号や文字を書くために大工が使う竹製の道具
「墨さし」に由来します。

## 特長

Sumisashiは、スクリーンショットへ注釈を加えて共有するまでの操作を
デスクトップ上で完結させます。

- `Command + V`または`Ctrl + V`でクリップボードの画像を貼り付け
- 矩形、矢印、フリーハンド、文字などの注釈
- Retinaスクリーンショットの表示サイズと書き出し解像度を維持
- PNGをクリップボードへコピー、または任意の場所へ保存
- 編集中のシーンを自動保存
- フォントと日本語辞書を同梱し、オフラインで動作
- タスクトレイまたはメニューバーに常駐し、必要なときだけウィンドウを表示

## 使い方

Sumisashiでスクリーンショットへ注釈を加える手順は次のとおりです。

1. OSのスクリーンショット機能などで画像をクリップボードへコピーします。
2. タスクトレイまたはメニューバーのSumisashiアイコンを選択してウィンドウを
   表示します。
3. macOSでは`Command + V`、WindowsとLinuxでは`Ctrl + V`を押して画像を
   貼り付けます。
4. 矩形、矢印、文字などを使って注釈を加えます。
5. **PNGをコピー**または**PNG保存**を選択します。

図形やテキストを複製するときは、キャンバスで対象を選択し、macOSでは
`Command + C` → `Command + V`、WindowsとLinuxでは`Ctrl + C` → `Ctrl + V`
を押します。Excalidrawの標準機能で、貼り付けた後も編集できます。

書き出し済みのシーンを閉じるとキャンバスはリセットされます。未書き出しの
シーンは下書きとして保持され、次回起動時に復元されます。

## オフライン動作

配布アプリには、React、Excalidraw、フォント、日本語辞書など、実行に必要な
フロントエンド資産がすべて含まれます。起動時はExcalidrawの資産パスを
アプリ内のURLへ固定するため、CDNや外部サーバーへ接続せずに編集できます。

シーンの自動保存にはWebView内のローカルストレージを使用します。画像の
貼り付け、PNGコピー、ファイル保存はTauriのネイティブ機能が処理します。

## 開発

開発には、Node.js 24以降、npm 11.17.0以降、Rust 1.94以降、および対象OS向けの
Tauriビルド環境が必要です。Node.js 24に付属するnpmが古い場合があるため、
`npm --version`で確認してください。

ロックファイルに従って依存関係をインストールします。

```bash
npm ci
```

開発版を起動します。

```bash
npm run dev
```

テスト、型チェック、lint、フロントエンドビルドをまとめて実行します。

```bash
npm run check
```

### 依存関係の更新

`.npmrc`ではインストール時のスクリプトとGit・URL指定の依存を無効にし、
新規に解決するバージョンは原則として公開から3日以上経ったものに限ります。
これらの設定と配布元のURLパス検証に対応したnpmを使うため、`devEngines`で
インストール前にnpmのバージョンを確認します。
更新時は`package-lock.json`と`src-tauri/Cargo.lock`の差分で配布元や
チェックサムを確認し、Rust側も公開日時を確認してください。

`package.json`の`overrides`は、Excalidraw 0.18.1が参照するRadix UIを
React 19対応版にし、間接依存のnanoid、lodash-es、KaTeXを脆弱性の
修正版に固定しています。Excalidrawの更新時に各指定の要否を再確認します。

```bash
npm audit
npm audit signatures
npm run check
cargo test --locked --manifest-path src-tauri/Cargo.toml
```

### ローカルビルド

配布ファイルは対象OS上でビルドします。OSごとの形式は
`tauri.*.conf.json`で定義しています。

macOSで現在のCPU向けアプリとDMGをビルドします。

```bash
APPLE_SIGNING_IDENTITY=- npm run build
```

Intel MacとApple Silicon Macの両方で動くUniversalアプリが必要な場合は、
両方のRust targetを追加してビルドします。

```bash
rustup target add aarch64-apple-darwin x86_64-apple-darwin
APPLE_SIGNING_IDENTITY=- npm run tauri build -- --target universal-apple-darwin
```

WindowsではNSISインストーラーをビルドします。

```powershell
npm run build
```

UbuntuまたはDebianでは、Tauriのシステム依存関係をインストールしてから
AppImageとDebianパッケージをビルドします。

```bash
sudo apt-get update
sudo apt-get install -y \
  libwebkit2gtk-4.1-dev \
  libayatana-appindicator3-dev \
  librsvg2-dev \
  patchelf \
  xdg-utils
npm run build
```

生成された配布ファイルは次のディレクトリに配置されます。

- macOS（現在のCPU）: `src-tauri/target/release/bundle/dmg/`
- macOS（Universal）:
  `src-tauri/target/universal-apple-darwin/release/bundle/dmg/`
- Windows: `src-tauri/target/release/bundle/nsis/`
- Linux: `src-tauri/target/release/bundle/appimage/`と
  `src-tauri/target/release/bundle/deb/`

## 技術構成

Sumisashiは、Tauri 2、React 19、TypeScript、Excalidrawで構成されています。
Rust側がタスクトレイまたはメニューバー、ウィンドウ、クリップボード、
ファイル保存を担当し、React側が編集画面、シーン管理、PNG書き出しを担当
します。
