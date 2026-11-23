---
status: 決定・修正実施済み（2026/08/10）
---

# ページラッパーのdivには明示的に`w-full`が必要（入れ子flex-columnでの幅ゆらぎ）

## 背景

[decisions/10](./10-label-wrapping-multiple-buttons-caused-click-forwarding-bug.md)のバグ調査中、ユーザーから「商品を選択すると親ボックスの幅が縮小する」という別の症状が報告された。当初はdecisions/10のクリック転送バグの副作用（再レンダリングの連鎖）を疑ったが、修正後も別途発生することが判明し、独立した原因だと分かった。

実際に検証したところ、原因は「フォームカードの幅が、その時表示されている中身（材料使用テーブルが実際の行を表示しているか、それとも「レシピが登録されていません」という長めの案内文を表示しているか）によって変わってしまう」ことだった。

構造を確認すると、`src/app/layout.tsx`の`<body className="min-h-full flex flex-col">`を起点に、各ページの`<div className='mx-auto flex max-w-* flex-col gap-6 p-8'>`という入れ子のflex-columnレイアウトになっていたが、このラッパーdivに明示的な`w-full`がなかった。`align-items`のデフォルト値（stretch相当）に委ねる形になっており、中身（特にCJKの折り返しを含む長文や、`<select>`を含む`flex-wrap`行など）によって、意図せず幅の計算結果が変動していた。

実際に計測したところ：
- 材料の`<select>`行が表示されている状態：フォーム幅 434px
- 材料が0件で案内文（「この商品にはレシピが登録されていません。〜」）が表示されている状態：フォーム幅 606px

ラッパーdivに`w-full`を追加したところ、中身に関わらず常に`max-w-*`いっぱい（672px）に固定されることを確認した。

## 決定

- `mx-auto flex max-w-* flex-col ...`というページラッパーのパターンを使っている全19画面（`src/app/record/`・`src/app/stock/`配下）と、ホーム画面（`src/app/page.tsx`）に、`w-full`を追加した（`mx-auto flex w-full max-w-* flex-col ...`）。
- 今後、`<body>`や他の親要素がflexである画面で、`mx-auto max-w-*`だけで幅を制御するラッパーdivを新設する際は、必ず`w-full`も明示的に付けること。中身の変化によって幅が揺れる不具合の再発を防ぐため。

## 影響・トレードオフ

- メリット：ページの横幅が中身に依存せず常に安定する。見た目のガタつき（レイアウトシフト）を防げる。
- デメリット：特になし。`w-full`は`max-w-*`の上限を変えるものではなく、むしろ意図通りの安定した挙動にするための明示化。

## 関連
- [decisions/10](./10-label-wrapping-multiple-buttons-caused-click-forwarding-bug.md)
- [目次に戻る](../README.md)
