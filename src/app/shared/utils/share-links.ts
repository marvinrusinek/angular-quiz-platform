/** The values a result share is built from (TODO #79: one place for the X and e-mail links, used by the Summary Statistics icons and the bottom Share buttons). */
export interface ShareValues {
  percentage: number;
  milestone: string;
  shareUrl: string;
}

/** The public x.com compose link ("Share on X"). */
const X_INTENT = 'https://x.com/intent/post';

export function xShareText(v: ShareValues): string {
  return `I scored ${v.percentage}/100 on this awesome quiz about Angular ${v.milestone}. Try to beat my score at`;
}

export function xShareHref(v: ShareValues): string {
  return `${X_INTENT}?text=${encodeURIComponent(xShareText(v))}&hashtags=quiz&url=${encodeURIComponent(v.shareUrl)}`;
}

export function emailShareHref(v: ShareValues): string {
  const subject = 'Try to beat my quiz score!';
  const body = `I scored ${v.percentage}% on this awesome quiz about Angular ${v.milestone}. Try to beat my score at ${v.shareUrl}`;
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/** The current X logo (24x24 viewBox, fill currentColor), for inline decorative use. */
export const X_LOGO_PATH =
  'M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z';
