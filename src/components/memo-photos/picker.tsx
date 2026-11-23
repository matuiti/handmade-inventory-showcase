'use client';

import { useRef, useState } from 'react';
import { MAX_MEMO_IMAGES } from '@/lib/domain/memo-images';
import { discardMemoImages } from './actions';
import { shrinkImage, uploadMemoImage } from './upload';

/**
 * メモの写真1枚。保存済みの写真はurlだけ、新しく選んだ写真は縮小済みのblobを持つ
 * （新しい写真のアップロードは「保存」を押したときにまとめて行う）。
 */
type MemoPhoto =
  | { id: string; previewUrl: string; url: string }
  | { id: string; previewUrl: string; blob: Blob };

/**
 * 記録画面・メモの編集で共通の、写真の選択状態（最大MAX_MEMO_IMAGES枚、docs/decisions/23）。
 * initialUrlsに保存済みの写真を渡すと、それを並べた状態から始める。
 */
export function useMemoPhotos(initialUrls: string[] = []) {
  const [photos, setPhotos] = useState<MemoPhoto[]>(() =>
    initialUrls.map((url) => ({ id: url, previewUrl: url, url })),
  );
  const [isShrinking, setIsShrinking] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const addPhotos = async (files: File[]) => {
    if (files.length === 0) return;
    const room = MAX_MEMO_IMAGES - photos.length;
    setPhotoError(files.length > room ? `写真は${MAX_MEMO_IMAGES}枚までです` : null);
    setIsShrinking(true);
    const added = await Promise.all(
      files.slice(0, room).map(async (file) => {
        const blob = await shrinkImage(file);
        return {
          // crypto.randomUUIDはhttpのLAN IPでスマホ確認するとき使えないので自前で作る
          id: `${Date.now()}-${Math.random()}`,
          blob,
          previewUrl: URL.createObjectURL(blob),
        };
      }),
    );
    setPhotos((prev) => [...prev, ...added].slice(0, MAX_MEMO_IMAGES));
    setIsShrinking(false);
  };

  const removePhoto = (id: string) => {
    setPhotos((prev) => {
      const target = prev.find((photo) => photo.id === id);
      if (target && 'blob' in target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((photo) => photo.id !== id);
    });
  };

  /**
   * 新しい写真を /api/stock-checks/images に送り、保存済みの写真と合わせた並び順のURLを返す。
   * 1枚でも送れなかったら、送れた分をDriveから消してエラーにする（写真が欠けたまま保存しない）。
   */
  const uploadPhotos = async (): Promise<string[]> => {
    const results = await Promise.allSettled(
      photos.map((photo) =>
        'blob' in photo ? uploadMemoImage(photo.blob) : Promise.resolve(photo.url),
      ),
    );
    const failed = results.find(
      (result): result is PromiseRejectedResult => result.status === 'rejected',
    );
    if (failed) {
      const uploaded = results.flatMap((result, index) =>
        result.status === 'fulfilled' && 'blob' in photos[index]
          ? [result.value]
          : [],
      );
      if (uploaded.length > 0) await discardMemoImages(uploaded);
      throw failed.reason instanceof Error
        ? failed.reason
        : new Error('写真を送れませんでした');
    }
    return results.map(
      (result) => (result as PromiseFulfilledResult<string>).value,
    );
  };

  return {
    photos,
    isShrinking,
    photoError,
    addPhotos,
    removePhoto,
    uploadPhotos,
    // 保存済みの写真から変わったか（外した・足した）
    hasChanges:
      photos.length !== initialUrls.length ||
      photos.some((photo, index) => !('url' in photo) || photo.url !== initialUrls[index]),
  };
}

/**
 * 写真のプレビュー（4列）と「＋ 写真」の枠。
 * labelで<input type=file>を包むとクリックの転送で誤作動したことがある
 * （docs/decisions/10）ので、ボタンからinputをclick()する。
 */
export function MemoPhotoPicker({
  state,
  disabled,
}: {
  state: ReturnType<typeof useMemoPhotos>;
  disabled?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { photos, isShrinking, photoError, addPhotos, removePhoto } = state;
  return (
    <div className='flex flex-col gap-1'>
      <div className='grid grid-cols-4 gap-2'>
        {photos.map((photo) => (
          <div key={photo.id} className='relative'>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photo.previewUrl}
              alt=''
              className='aspect-square w-full rounded-lg object-cover'
            />
            <button
              type='button'
              onClick={() => removePhoto(photo.id)}
              disabled={disabled}
              aria-label='この写真を外す'
              className='absolute -top-1.5 -right-1.5 flex size-6 items-center justify-center rounded-full bg-gray-700 text-sm leading-none text-white shadow-sm disabled:opacity-50'
            >
              ×
            </button>
          </div>
        ))}
        {photos.length < MAX_MEMO_IMAGES && (
          <button
            type='button'
            onClick={() => inputRef.current?.click()}
            disabled={isShrinking || disabled}
            className='flex aspect-square w-full flex-col items-center justify-center gap-0.5 rounded-lg border-2 border-dashed border-brand-200 bg-white text-xs font-semibold text-gray-500 transition-colors active:bg-brand-50 disabled:opacity-50'
          >
            <span className='text-xl leading-none'>＋</span>
            {isShrinking ? '読込中…' : '写真'}
          </button>
        )}
        <input
          ref={inputRef}
          type='file'
          accept='image/*'
          multiple
          hidden
          onChange={(e) => {
            void addPhotos([...(e.target.files ?? [])]);
            // 同じ写真を外したあと選び直せるよう、選択をリセットする
            e.target.value = '';
          }}
        />
      </div>
      {photoError && <p className='text-xs text-red-600'>{photoError}</p>}
    </div>
  );
}
