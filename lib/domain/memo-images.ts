// 記録のメモに添付する写真（docs/decisions/19・23）

// 1回の記録に添付できる写真の上限（docs/decisions/19の仮決め）
export const MAX_MEMO_IMAGES = 4;

// ブラウザ側で縮小するときの長辺（スマホの写真は5MBを超えやすいため）
export const MEMO_IMAGE_MAX_EDGE = 1600;
