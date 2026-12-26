import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, Line, Polyline, Rect } from 'react-native-svg';

import colors from '@/constants/colors.json';

import { Card, Heading, Muted } from './ui';

export type Point = { label: string; value: number | null };

const HEIGHT = 120;
const PAD = 6;

type Props = { title: string; unit: string; color: string; points: Point[]; kind?: 'bar' | 'line' };

/** Tap anywhere along the chart to read that day's value. */
export function Chart({ title, unit, color, points, kind = 'bar' }: Props) {
  const [width, setWidth] = useState(0);
  const [picked, setPicked] = useState<number>();
  const known = points.filter((p) => p.value !== null).map((p) => p.value!);

  if (known.length === 0) {
    return (
      <Card>
        <Heading>{title}</Heading>
        <Muted>No data yet.</Muted>
      </Card>
    );
  }

  // Bars start at zero; a line (weight) zooms to its own range so small changes show.
  const max = Math.max(...known, kind === 'bar' ? 0 : -Infinity);
  const min = Math.min(...known, kind === 'bar' ? 0 : Infinity);
  const span = max - min || 1;
  const step = width / points.length;
  const x = (i: number) => step * i + step / 2;
  const y = (value: number) => PAD + (HEIGHT - PAD * 2) * (1 - (value - min) / span);

  const lastKnown = points.findLastIndex((p) => p.value !== null);
  const shown = points[picked ?? lastKnown];

  return (
    <Card>
      <Heading>{title}</Heading>
      <Text className="font-inter text-sm text-secondary">
        {`${shown.label}: ${shown.value === null ? 'no data' : `${Math.round(shown.value * 10) / 10} ${unit}`}`}
      </Text>
      <Pressable
        accessibilityLabel={`${title}, latest ${points[lastKnown].value} ${unit}`}
        className="mt-2"
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        onPress={(e) =>
          setPicked(Math.min(points.length - 1, Math.max(0, Math.floor(e.nativeEvent.locationX / step))))
        }>
        <View pointerEvents="none">
          <Svg width={width} height={HEIGHT}>
            <Line x1={0} x2={width} y1={y(Math.max(min, 0))} y2={y(Math.max(min, 0))} stroke={colors.border} />
            {width > 0 && kind === 'bar'
              ? points.map((p, i) =>
                  p.value === null ? null : (
                    <Rect
                      key={i}
                      x={x(i) - step * 0.35}
                      width={step * 0.7}
                      y={Math.min(y(p.value), y(0))}
                      height={Math.max(Math.abs(y(p.value) - y(0)), 1)}
                      rx={2}
                      fill={p.value < 0 ? colors.error : color}
                      opacity={picked === undefined || picked === i ? 1 : 0.4}
                    />
                  ),
                )
              : null}
            {width > 0 && kind === 'line' ? (
              <>
                <Polyline
                  points={points
                    .flatMap((p, i) => (p.value === null ? [] : [`${x(i)},${y(p.value)}`]))
                    .join(' ')}
                  fill="none"
                  stroke={color}
                  strokeWidth={2}
                />
                {points.map((p, i) =>
                  p.value === null ? null : (
                    <Circle key={i} cx={x(i)} cy={y(p.value)} r={picked === i ? 5 : 3} fill={color} />
                  ),
                )}
              </>
            ) : null}
          </Svg>
        </View>
      </Pressable>
      <View className="flex-row justify-between">
        <Muted>{points[0].label}</Muted>
        <Muted>{points[points.length - 1].label}</Muted>
      </View>
    </Card>
  );
}
