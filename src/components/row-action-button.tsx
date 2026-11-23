'use client';

import type { ButtonHTMLAttributes } from 'react';

// 「編集」「削除」などの小さな操作ボタン（docs/decisions/28）。
// ダッシュボードの共通部品RowActionButton（ダッシュボードのdecisions/50）と同じ見た目：
// 文字リンク風だと押せることが分かりにくいため枠付きにし、削除は赤枠にして編集と区別する。

const baseClass =
  'inline-flex items-center justify-center rounded-md border bg-white px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors disabled:opacity-40 disabled:cursor-not-allowed';

const variantClass = {
  edit: 'border-ocean-300 text-ocean-700 hover:bg-ocean-50 active:bg-ocean-50',
  delete: 'border-red-300 text-red-600 hover:bg-red-50 active:bg-red-50',
} as const;

type RowActionButtonProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'type' | 'className'
> & {
  variant: keyof typeof variantClass;
};

export function RowActionButton({ variant, ...props }: RowActionButtonProps) {
  return (
    <button
      type='button'
      className={`${baseClass} ${variantClass[variant]}`}
      {...props}
    />
  );
}
