# EYE Lite

**引き継ぎを、一枚の地図に。** 画面・API・データの関係を手作業で整理し、開発の引き継ぎに使えるMarkdownを作る、小さなブラウザアプリです。入力や書き出しはサーバーに送らず、アカウント・APIキー・有料サービスは不要です。

## 使う

1. Node.jsがあればテストを実行できますが、利用時は不要です。ダウンロードしたソースのあるフォルダで `python3 -m http.server 8000 --bind 127.0.0.1` を実行し、ブラウザで `http://127.0.0.1:8000/` を開きます。任意の静的ホストでも実行できます。
2. 架空の図書貸出サンプルを確認し、「新しいマップ」から画面、API、データのカードと接続を登録します。
3. Markdownを引き継ぎ資料へ。編集を続けたいときはJSON保存し、別端末のEYE Liteに読み込みます。

ブラウザ内の保存は、同じブラウザ・同じURLで開く場合に有効です。履歴消去やプライベートブラウズで消える場合があるため、JSONバックアップを残してください。JSONやMarkdownを書き出した後の共有範囲は利用者が管理してください。アプリは1端末・1マップ、最大カード40枚・接続100本です。自動コード解析、AI解析、同期や複数人同時編集はありません。

## English quick start

EYE Lite is a manual, local-first handoff map for small software systems. Connect UI, API, and data cards, take short notes, and export a plain Markdown handoff or portable JSON. Serve this directory with any static web server. No build, dependencies, telemetry, or live service credentials are required. All examples are fictional. Review exported files before sharing them.

## Development / maintenance

- Tests: `node --test model.test.js` (Node.js 20+).
- Source: `model.js` validates import, graph state and export; `app.js` provides the UI.
- Issues and pull requests are welcome. Please use invented data in reproduction steps; don't include private diagrams, tokens, customer names or production details.
- Licensed under [MIT](LICENSE).
