import ArtWidget, { type ArtWidgetProps } from '../widgets/ArtWidget';
import { widgetIllustUri } from './photos';
import { buildWidgetTimeline } from './widget-plan';
import type { AppData } from './types';

let illust: string | undefined;

export function syncWidget(data: AppData) {
  const entries = buildWidgetTimeline(data, new Date());
  const push = () =>
    ArtWidget.updateTimeline(entries.map((e) => ({ date: e.date, props: { ...e.props, emptyImageUri: illust ?? '' } as ArtWidgetProps })));
  push();
  // 作品がまだない日のための絵を、はじめの1回だけウィジェットから読める場所へ置く
  if (!illust && entries.some((e) => e.props.empty)) {
    widgetIllustUri()
      .then((uri) => {
        if (!uri) return;
        illust = uri;
        push();
      })
      .catch(() => {});
  }
}
