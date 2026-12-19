import { HStack, Image, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  aspectRatio,
  clipShape,
  containerBackground,
  font,
  foregroundStyle,
  frame,
  lineLimit,
  minimumScaleFactor,
  opacity,
  resizable,
  shadow,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

export type ArtWidgetProps = {
  empty: boolean;
  imageUri: string;
  /** 「1年前の今日」「きょうの1枚」 */
  reason: string;
  /** 「ゆい 4歳2ヶ月」 */
  caption: string;
  title: string;
  date: string;
  accent: string;
  /** 作品がまだないときの絵（App Group 内のファイル）。なければ空 */
  emptyImageUri?: string;
};

// ウィジェットは独立した環境で動くため、この関数の外の変数・関数は使えない
const ArtWidget = (props: ArtWidgetProps, env: WidgetEnvironment) => {
  'widget';
  const paper = '#FFFBF3';
  const ink = '#2F2A24';
  const family = env.widgetFamily;

  if (family === 'accessoryInline') {
    return <Text modifiers={[containerBackground('#00000000', 'widget')]}>{props.empty ? '絵を残そう' : `${props.reason}：${props.caption}`}</Text>;
  }
  if (family === 'accessoryRectangular') {
    return (
      <VStack alignment="leading" spacing={1} modifiers={[containerBackground('#00000000', 'widget')]}>
        <Text modifiers={[font({ size: 12, weight: 'bold' }), lineLimit(1)]}>{props.empty ? '作品ギャラリー' : props.reason}</Text>
        <Text modifiers={[font({ size: 14, weight: 'heavy' }), lineLimit(1), minimumScaleFactor(0.7)]}>{props.empty ? '絵を残そう' : props.title || props.caption}</Text>
        <Text modifiers={[font({ size: 11 }), lineLimit(1), opacity(0.8)]}>{props.empty ? '' : props.caption}</Text>
      </VStack>
    );
  }

  if (props.empty || !props.imageUri) {
    return (
      <VStack spacing={6} modifiers={[containerBackground(paper, 'widget')]}>
        {props.emptyImageUri ? (
          <Image uiImage={props.emptyImageUri} modifiers={[resizable(), aspectRatio({ contentMode: 'fit' }), frame({ maxWidth: 88, maxHeight: 88 })]} />
        ) : (
          <Image systemName="paintbrush.pointed.fill" modifiers={[font({ size: 30 }), foregroundStyle('#F26B3A')]} />
        )}
        <Text modifiers={[font({ size: 14, weight: 'bold' }), foregroundStyle(ink)]}>絵を残そう</Text>
        <Text modifiers={[font({ size: 11 }), foregroundStyle(ink), opacity(0.7)]}>アプリで作品を追加</Text>
      </VStack>
    );
  }

  const picture = (max: number) => (
    <Image
      uiImage={props.imageUri}
      modifiers={[
        resizable(),
        aspectRatio({ contentMode: 'fit' }),
        frame({ maxWidth: max, maxHeight: max }),
        clipShape('roundedRectangle', 6),
        shadow({ radius: 3, y: 2, color: '#00000033' }),
      ]}
    />
  );

  if (family === 'systemMedium') {
    return (
      <HStack spacing={14} modifiers={[containerBackground(paper, 'widget')]}>
        {picture(130)}
        <VStack alignment="leading" spacing={4}>
          <Text modifiers={[font({ size: 12, weight: 'bold' }), foregroundStyle(props.accent), lineLimit(1)]}>{props.reason}</Text>
          <Text modifiers={[font({ size: 18, weight: 'heavy', design: 'rounded' }), foregroundStyle(ink), lineLimit(2), minimumScaleFactor(0.7)]}>
            {props.title || 'むだい'}
          </Text>
          <Spacer />
          <Text modifiers={[font({ size: 12, weight: 'semibold' }), foregroundStyle(ink), lineLimit(1)]}>{props.caption}</Text>
          <Text modifiers={[font({ size: 11 }), foregroundStyle(ink), opacity(0.6), lineLimit(1)]}>{props.date}</Text>
        </VStack>
        <Spacer />
      </HStack>
    );
  }

  if (family === 'systemLarge') {
    return (
      <VStack spacing={8} modifiers={[containerBackground(paper, 'widget')]}>
        <HStack>
          <Text modifiers={[font({ size: 13, weight: 'bold' }), foregroundStyle(props.accent)]}>{props.reason}</Text>
          <Spacer />
          <Text modifiers={[font({ size: 12 }), foregroundStyle(ink), opacity(0.6)]}>{props.date}</Text>
        </HStack>
        {picture(300)}
        <Spacer />
        <HStack>
          <Text modifiers={[font({ size: 15, weight: 'heavy', design: 'rounded' }), foregroundStyle(ink), lineLimit(1)]}>{props.title || 'むだい'}</Text>
          <Spacer />
          <Text modifiers={[font({ size: 12, weight: 'semibold' }), foregroundStyle(ink), lineLimit(1)]}>{props.caption}</Text>
        </HStack>
      </VStack>
    );
  }

  // systemSmall：額縁のように絵を真ん中に
  return (
    <VStack spacing={4} modifiers={[containerBackground(paper, 'widget')]}>
      {picture(110)}
      <Text modifiers={[font({ size: 10, weight: 'bold' }), foregroundStyle(props.accent), lineLimit(1), minimumScaleFactor(0.7)]}>{`${props.reason} · ${props.caption}`}</Text>
    </VStack>
  );
};

export default createWidget('ArtWidget', ArtWidget);
