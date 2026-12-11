import ArtWidget, { type ArtWidgetProps } from '../widgets/ArtWidget';
import { buildWidgetTimeline } from './widget-plan';
import type { AppData } from './types';

export function syncWidget(data: AppData) {
  const entries = buildWidgetTimeline(data, new Date());
  ArtWidget.updateTimeline(entries.map((e) => ({ date: e.date, props: e.props as ArtWidgetProps })));
}
