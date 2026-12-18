# 卓球

[Hibiki2026/Mini-games の卓球](https://github.com/Hibiki2026/Mini-games/tree/6083b49ceac7a479789661400439e0385b19dbb7/games/table-tennis) を単独で開けるようにしたコピーです。

リポジトリのルートを静的サイトとして配信してください。ビルドは不要です。ローカルでは `python3 -m http.server 8000` を実行し、ブラウザで `http://localhost:8000/` を開きます。Three.js は元のゲームと同じ CDN から読み込みます。

オンライン対戦、ランキング、報告フォームはコピー元と同じサービスに接続します。端末内のセーブデータはサイトごとに保存されます。

[オンライン対戦サーバーのソース](https://github.com/Hibiki2026/Mini-games/tree/111e97282e71994010f318ad987f787849d1ca34/table-tennis-online) も収録しています。別のサーバーとして動かす場合は、Node.js 20 以上で `table-tennis-online` 内から `npm install` と `node server.mjs` を実行します。サーバーは `../games/table-tennis/physics.mjs` を参照します。独自の対戦サーバーに接続するには、ゲーム本体の `httpOnlineUrl` を変更してください。
