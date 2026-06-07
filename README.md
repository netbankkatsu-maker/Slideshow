# Google 画像検索スライドショー

Googleの画像を検索してスライドショーで楽しめるWebアプリです。

## セットアップ

### 1. APIキーを取得

1. **Google API Key**: [Google Cloud Console](https://console.cloud.google.com/) でプロジェクトを作成し、「Custom Search API」を有効化してAPIキーを発行
2. **CSE ID**: [Programmable Search Engine](https://programmablesearchengine.google.com/) で検索エンジンを作成（「ウェブ全体を検索」をオン、「画像検索」をオン）

### 2. インストールと起動

```bash
npm install
npm start
```

ブラウザで `http://localhost:3000` を開く。

### 3. アプリ内でAPI設定

右上の「設定」ボタンからAPIキーとCSE IDを入力して保存。

## 操作方法

| 操作 | 説明 |
|------|------|
| `Space` | 再生/一時停止 |
| `←` / `→` | 前/次の画像 |
| `F` | フルスクリーン |
| スワイプ | 前/次の画像（モバイル） |

## 機能

- Google Custom Search APIで画像検索
- 自動スライドショー（1〜10秒で速度調整）
- フルスクリーン表示
- サムネイル一覧
- 続きを読み込む（最大90枚）
- キーボード・タッチ操作対応
- APIキーはブラウザのローカルストレージに保存
