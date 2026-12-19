/** アプリの中の絵（scripts/gen-illust.py で描いた自作の絵。背景は透明） */
export const ILLUST = {
  welcome: require('../../assets/illust/welcome.png'),
  plus: require('../../assets/illust/plus.png'),
  gallery: require('../../assets/illust/empty-gallery.png'),
  timeline: require('../../assets/illust/empty-timeline.png'),
  calendar: require('../../assets/illust/empty-calendar.png'),
  firstArt: require('../../assets/illust/first-art.png'),
  widget: require('../../assets/illust/widget.png'),
} as const;

/** 横÷縦 */
export const ILLUST_RATIO: Record<keyof typeof ILLUST, number> = {
  welcome: 900 / 560,
  plus: 900 / 560,
  gallery: 4 / 3,
  timeline: 4 / 3,
  calendar: 4 / 3,
  firstArt: 4 / 3,
  widget: 1,
};

export type IllustName = keyof typeof ILLUST;
