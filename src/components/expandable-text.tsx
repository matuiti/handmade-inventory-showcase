'use client';

import { useEffect, useRef, useState } from 'react';
import { RowActionButton } from '@/components/row-action-button';

// 保存済みの長文（メモ履歴のメモなど）を表示する部品（docs/decisions/28）。
// ダッシュボードの共通部品ExpandableText（ダッシュボードのdecisions/52）と同じ挙動：
// 長い文章でカードが縦に伸びすぎないよう指定行数で省略し、実際に省略されているときだけ
// 「続きを見る」でその場に全文を開く。もう一度押すと閉じる。
// 行数はTailwindがクラス名を静的に拾えるよう、使う値だけを対応表で持つ
const clampClass = {
  2: 'line-clamp-2',
  3: 'line-clamp-3',
} as const;

export function ExpandableText({
  text,
  lines = 3,
  className,
}: {
  text: string;
  lines?: keyof typeof clampClass;
  className?: string;
}) {
  const textRef = useRef<HTMLParagraphElement>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isClamped, setIsClamped] = useState(false);

  useEffect(() => {
    const el = textRef.current;
    if (!el || isExpanded) return;
    const check = () => setIsClamped(el.scrollHeight > el.clientHeight + 1);
    check();
    // 画面幅が変わると折り返し位置も変わるので、そのたびに省略されているかを判定し直す
    const observer = new ResizeObserver(check);
    observer.observe(el);
    return () => observer.disconnect();
  }, [text, isExpanded]);

  return (
    <div>
      <p
        ref={textRef}
        className={`whitespace-pre-wrap break-words ${isExpanded ? '' : clampClass[lines]} ${className ?? ''}`}
      >
        {text}
      </p>
      {(isClamped || isExpanded) && (
        <div className='mt-1 text-right'>
          <RowActionButton
            variant='edit'
            aria-expanded={isExpanded}
            onClick={() => setIsExpanded((v) => !v)}
          >
            {isExpanded ? '閉じる' : '続きを見る'}
          </RowActionButton>
        </div>
      )}
    </div>
  );
}
