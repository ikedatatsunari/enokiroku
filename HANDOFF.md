# えのきろく 引き継ぎメモ（ChatGPT / Codex 向け）

最終更新: 2026-12-15

## 1. アプリの概要

- **名前**: えのきろく（「絵の記録」）。商標・同名アプリは確認済みで、該当なし
- **内容**: 子どもが描いた絵や工作を撮影・スキャンして残すと、年齢つきの「成長の年表」と作品集になる iOS アプリ
- **対象**: 日本の、未就学〜小学生の子を持つ親
- **方針**: 広告なし。写真・声はすべて端末内に保存し、サーバーは使わない
- **競合**: MUSEUM（星4.7、評価約1,500件）とは正面から勝負しない。次の4つで差をつける
  - 成長の年表
  - 祖父母向けの月まとめ画像
  - 紙の絵の自動補正スキャン
  - 本人の声メモ
- **オーナー**: コードは書かない。指示と実機での確認だけを行う。やり取りは日本語

## 2. ID・アカウント（値ではなく場所だけを記載）

| 項目 | 値 |
|---|---|
| Bundle ID | `jp.kodomonoe.app`（名前と関係ない中立のID。変更しない） |
| ウィジェット拡張 | `jp.kodomonoe.app.ExpoWidgetsTarget` |
| App Group | `group.jp.kodomonoe.app`（Apple Developer に登録済み。両方のIDに紐付け済み） |
| Expo / EAS | `@tatsunaris-team/kodomo-no-e`（projectId は app.json の extra.eas） |
| App Store Connect | ascAppId `6846336866`（eas.json の submit） |
| GitHub | `ikedatatsunari/enokiroku`（公開。Actions の macOS ランナーが無料） |
| TestFlight | 内部グループ「家族・自分」。オーナーが外れて「テスターが削除されました」と出ることがある。その場合はグループにテスターを戻す |

秘密情報（Expoトークン、App Store Connect APIキー、証明書）は GitHub Secrets と Expo 側にあります。**チャットやコードに値を書かないでください。**

## 3. 技術スタック

- Expo SDK 58（React Native 0.88、React 19.3）、Expo Router（`src/app/` がそのまま画面になる）、TypeScript strict
- 主なライブラリ
  - ネイティブタブ：`expo-router/native-tabs`
  - 画像：`expo-image` / `expo-image-manipulator` / `expo-image-picker`
  - ファイル：`expo-file-system`（新API：File / Directory / FileHandle）
  - 音声：`expo-audio`（録音・再生）
  - 通知：`expo-notifications`
  - ウィジェット：`expo-widgets` + `@expo/ui/swift-ui`
  - 画像の書き出し：`react-native-view-shot`
  - バックアップの zip：`fflate`
  - ファイル選択：`expo-document-picker`
- 独自ネイティブモジュール（Swift、`modules/`）
  - `art-scan`：VisionKit の `VNDocumentCameraViewController`。紙の四隅を自動で補正し、複数枚を続けてスキャンできる
  - `subject-cutout`：Vision による被写体の切り抜き（iOS 17+）。推し日和から流用。現在は未使用で、工作の切り抜き用に同梱している
- **Expo の API は版ごとに変わります。** 学習データの知識に頼らず、`https://docs.expo.dev/versions/v58.0.0/` を確認してください（AGENTS.md 参照）

## 4. フォルダ構成

```
src/app/            画面（Expo Router）
  (tabs)/           ホーム / 成長の年表 / 作品集 / 設定
  add.tsx           作品の追加（スキャン・写真の複数選択・カメラ、声メモ）
  art/[id].tsx      作品の詳細（拡大、前後の作品へ移動、共有、削除）
  art/edit.tsx      作品の編集
  child/edit.tsx    子どもの登録（誕生日は任意）
  summary.tsx       月まとめ画像（1080×1350、デザイン3種）
  compare.tsx       くらべる画像（1080×1080）
  onthisday.tsx     〇年前の今日
  backup.tsx        zip でのバックアップと復元
src/lib/            ロジック（純粋関数は test/ で Node のテストあり）
  art.ts            年表・月まとめの選び方・〇年前の今日・日替わりの1枚
  dates.ts          年齢計算（「3歳2ヶ月」）・EXIF の日付
  photos.ts         取り込みと保存（長辺1600/480/360px）。URI をファイル名から再解決
  store.tsx         AsyncStorage に保存する状態（AppData）
  notify-plan.ts    通知の予定（毎月1日19時のまとめ、〇年前の今日8時）
  widget-plan.ts    ウィジェットの2週間分のタイムライン
  *.web.ts          Web ではウィジェット・通知を無効にする差し替え
  demo.ts           Web 確認用のサンプル（/?demo=1）
src/widgets/ArtWidget.tsx   ウィジェット本体（小・中・大・ロック画面）
modules/            独自ネイティブモジュール
test/               node --test のテスト
.github/workflows/ios.yml   GitHub の Mac でのビルド
```

## 5. 開発コマンド

```bash
npm ci
npx tsc --noEmit                 # 型チェック
npx expo lint                    # lint（React Compiler のルールあり。描画中に Date.now() などを呼ばない）
node --test test/*.test.ts       # ロジックのテスト
npx expo export -p web           # Web で表示を確認（dist を配信して /?demo=1）
npx expo install <pkg>           # 依存の追加は必ずこれで（SDK に合う版が入る）
```

`ios/` と `android/` は自動生成されます。手で作ったり編集したりしないでください（設定は app.json とプラグインで行う）。

## 6. ビルドと TestFlight への提出

**ビルドを始める前に、必ずオーナーの許可を取ってください。** 利用上限を節約するためのオーナーの方針です。

1. `ios-build` ブランチに push すると、GitHub Actions（macos-26）が `eas build --local` でビルドする
   ```bash
   git push -f origin main:ios-build
   ```
2. できた `.ipa` は、下書きリリース `ios-<版>-run<N>` に添付される。失敗したときは `ios-failed-run<N>` に実行のURLが入る
3. 提出は `eas submit -p ios --path app.ipa --non-interactive`
   - 実行には、eas.json の `${ASC_ISSUER_ID}` と `${ASC_KEY_ID}` を一時的に実際の値へ置き換える必要がある
   - 置き換えた値はコミットしない。提出後は元に戻す
4. ビルド番号は EAS 側で自動的に増える（`appVersionSource: remote`）

### 補足

- 証明書とプロファイルは EAS に保存されている
- App Group を変えたときは、古いプロファイルを削除してから作り直す必要がある
- App Store Connect のアプリ枠は、API からは作れない（オーナーが画面で作成済み）

## 7. 現状（2026-12-15時点）

- **1.0.0（ビルド1）**：TestFlight で配信中
- **オーナーによる実機確認**：未報告
  - 確認してほしい点：スキャンの台形補正、声メモの再生、ウィジェットの表示
- **ストア掲載**：未着手（スクリーンショット、説明文、プライバシーポリシー、サポートURL）
  - サポートページは、推し日和・ちょいほぐと同じく Netlify で作る想定。`src/lib/config.ts` の `SITE_URL` はまだ仮の値
- **課金（Plus）**：未実装
  - 価格はオーナー承認済み：月額300円 / 年額2,400円 / 買い切り4,800円
  - 推し日和・ちょいほぐは `expo-iap`（StoreKit 直接、RevenueCat は使わない）で実装している

## 8. 残っている課題と改善案

- Plus の内容（案）：
  - 子ども3人以上
  - 月まとめのデザイン追加
  - 写真集（PDF）の書き出し
  - iCloud への自動バックアップ
  - 年表の動画化
- ストア用のスクリーンショット：Web 版の `/?demo=1` をヘッドレス Chrome で撮影し、1290×2796 に合成する
- 「作品を捨てる前に残す」ことを後押しする通知（例：月末の「今月の作品、残しましたか？」）
- 工作の写真を `subject-cutout` で切り抜き、背景を白くする

## 9. 注意点

- 画像の URI は絶対パスで保存されるが、iOS ではアプリのフォルダのパスが変わることがある
  - そのため、`normalize()` / `resolveUri()` でファイル名から今のパスを作り直している。この仕組みは壊さないこと
- ウィジェットのメモリ制限は厳しく、大きい画像を使うと真っ白になる
  - ウィジェット用の画像は長辺360px にし、App Group のフォルダに置く
- 効能をうたう表現（「才能が伸びる」など）は使わない
- 子ども向けアプリではなく、親向けのアプリとして審査に出す
  - Kids カテゴリにすると、制約が増えるため

## 10. 素材とライセンスの作り方

- 絵はすべて自作のスクリプトで描く（外部の画像・AI 生成物は使わない）
  - 見本の絵 `python3 scripts/gen-demo.py`、アイコン `python3 scripts/gen-icon.py`、アプリの中のクレヨンの絵 `python3 scripts/gen-illust.py`
- ライセンス画面のデータ `node scripts/gen-licenses.mjs`（依存を増やしたら必ず実行。商用利用を確認できないライセンスがあると止まる）
  - iOS のネイティブ部品など node_modules の外のものは `scripts/third-party-licenses.json` に書き、`node scripts/fetch-licenses.mjs` で全文を取る
  - iOS 部品の版は `ios/Podfile.lock`（ビルドで実際に入った版）があればそこから読む。ビルドの記録から持ってきたファイルは `--lock ファイル` で両方のスクリプトに渡す。全文の版と合わないと gen-licenses が止まるので、先に fetch-licenses で取り直す
- 背景を白くした写真の元は `orig/` に残し、`originalUri` で戻せる。バックアップにも入る
