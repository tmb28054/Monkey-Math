import React, { useEffect, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeInDown,
  ZoomIn,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Line, Path } from 'react-native-svg';
import { StoryPart } from '../engine/types';
import { BananaGroup, Visual } from '../lessons/types';
import { Banana, Bunch, Monkey } from './art';
import { AVATARS } from './avatars';
import { colors } from './theme';

const MONKEY = AVATARS[0]!;

/** Size of one banana so that all groups fit in `width`. */
function bananaSize(groups: BananaGroup[], width: number): number {
  const items = groups.reduce((n, g) => n + g.bunches + g.ones, 0);
  const perRow = Math.max(4, Math.ceil(Math.sqrt(items * 2.2)));
  return Math.max(26, Math.min(56, Math.floor(width / (perRow * Math.max(1, groups.length) * 0.9))));
}

function Pile({ group, size, offset }: { group: BananaGroup; size: number; offset: number }) {
  const firstCrossed = group.ones - group.crossed;
  return (
    <View style={styles.pile}>
      <View style={[styles.pileItems, { maxWidth: size * 6.5 }]}>
        {Array.from({ length: group.bunches }, (_, i) => (
          <Animated.View key={`b${i}`} entering={ZoomIn.springify().delay(offset + i * 70)}>
            <Bunch size={size * 1.5} />
          </Animated.View>
        ))}
        {Array.from({ length: group.ones }, (_, i) => (
          <Animated.View key={`o${i}`} entering={ZoomIn.springify().delay(offset + (group.bunches + i) * 70)}>
            <Banana size={size} crossed={i >= firstCrossed} />
          </Animated.View>
        ))}
        {group.bunches + group.ones === 0 ? <Text style={styles.empty}>none</Text> : null}
      </View>
      <View style={[styles.badge, { backgroundColor: colors.tone[group.tone] }]}>
        <Text style={styles.badgeText}>{group.label}</Text>
      </View>
    </View>
  );
}

function Bananas({ groups, width }: { groups: BananaGroup[]; width: number }) {
  const size = bananaSize(groups, width);
  return (
    <View style={styles.row}>
      {groups.map((g, i) => (
        <Pile key={`${i}-${g.label}-${g.bunches}-${g.ones}-${g.crossed}`} group={g} size={size} offset={i * 150} />
      ))}
    </View>
  );
}

function Hops({
  visited,
  max,
  direction,
  tally,
  width,
}: {
  visited: number[];
  max: number;
  direction: 'up' | 'down';
  tally: string;
  width: number;
}) {
  const pad = 36;
  const usable = Math.max(100, width - pad * 2);
  const xOf = (v: number) => pad + (max === 0 ? 0 : (v / max) * usable);
  const current = visited[visited.length - 1] ?? 0;
  const x = useSharedValue(xOf(current));
  const y = useSharedValue(0);

  useEffect(() => {
    x.value = withTiming(xOf(current), { duration: 600 });
    y.value = withSequence(withTiming(-40, { duration: 280 }), withSpring(0));
    // xOf closes over width and max, which are part of the visual.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, max, width]);

  const monkeyStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value - 28 }, { translateY: y.value }],
  }));

  const lineY = 100;
  return (
    <View style={{ width, height: 190 }}>
      <Svg width={width} height={190}>
        <Line x1={pad} y1={lineY} x2={pad + usable} y2={lineY} stroke={colors.ink} strokeWidth={4} strokeLinecap="round" />
        {visited.slice(1).map((v, i) => {
          // visited.slice(1)[i] follows visited[i], which always exists.
          const from = xOf(visited[i] as number);
          const to = xOf(v);
          const mid = (from + to) / 2;
          return (
            <Path
              key={`arc${i}`}
              d={`M${from} ${lineY} Q${mid} ${lineY - 46} ${to} ${lineY}`}
              stroke={direction === 'up' ? colors.green : colors.orange}
              strokeWidth={4}
              fill="none"
              strokeLinecap="round"
            />
          );
        })}
        {visited.map((v, i) => (
          <Line key={`t${i}`} x1={xOf(v)} y1={lineY - 8} x2={xOf(v)} y2={lineY + 8} stroke={colors.ink} strokeWidth={4} />
        ))}
      </Svg>
      {visited.map((v, i) => (
        <Animated.Text
          key={`l${i}-${v}`}
          entering={FadeIn.delay(200)}
          style={[styles.tick, { left: xOf(v) - 30, top: lineY + 14 }]}
        >
          {v}
        </Animated.Text>
      ))}
      <Animated.View style={[styles.hopMonkey, { top: lineY - 62 }, monkeyStyle]}>
        <Monkey avatar={MONKEY} size={56} mood="happy" />
      </Animated.View>
      {tally ? <Text style={styles.tally}>{tally}</Text> : null}
    </View>
  );
}

function Tree({ rows }: { rows: Extract<Visual, { kind: 'tree' }>['rows'] }) {
  return (
    <View style={styles.tree}>
      {rows.map((row, r) => (
        <Animated.View
          key={`row${r}-${row.map((n) => n.value).join('-')}`}
          entering={FadeInDown.delay(r === rows.length - 1 ? 120 : 0)}
          style={styles.treeRow}
        >
          {row.map((node, i) => (
            <View
              key={`${i}-${node.value}`}
              style={[styles.node, node.prime ? styles.nodePrime : styles.nodeComposite]}
            >
              <Text style={styles.nodeText}>{node.value}</Text>
            </View>
          ))}
        </Animated.View>
      ))}
      <Text style={styles.treeHint}>Green numbers are prime.</Text>
    </View>
  );
}

function Equation({ lines }: { lines: string[] }) {
  return (
    <View style={styles.equation}>
      {lines.map((line, i) => (
        <Animated.Text
          key={`${i}-${line}`}
          entering={FadeInDown.delay(i === lines.length - 1 ? 100 : 0)}
          style={[styles.eqLine, i === lines.length - 1 ? styles.eqLast : styles.eqEarlier]}
        >
          {line}
        </Animated.Text>
      ))}
    </View>
  );
}

/** A story with its numbers shown big and highlighted. */
export function StoryText({ parts, size = 26 }: { parts: StoryPart[]; size?: number }) {
  return (
    <Text style={[styles.story, { fontSize: size, lineHeight: size * 1.45 }]}>
      {parts.map((p, i) =>
        p.number ? (
          <Text key={i} style={[styles.storyNumber, { fontSize: size * 1.25 }]}>
            {p.text}
          </Text>
        ) : (
          <Text key={i}>{p.text}</Text>
        ),
      )}
    </Text>
  );
}

/** Draws one lesson frame's picture. */
export function VisualView({ visual }: { visual: Visual }) {
  const [width, setWidth] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  return (
    <View style={styles.holder} onLayout={onLayout} testID="visual">
      {width > 0 ? (
        visual.kind === 'bananas' ? (
          <Bananas groups={visual.groups} width={width} />
        ) : visual.kind === 'hops' ? (
          <Hops
            visited={visual.visited}
            max={visual.max}
            direction={visual.direction}
            tally={visual.tally}
            width={width}
          />
        ) : visual.kind === 'tree' ? (
          <Tree rows={visual.rows} />
        ) : visual.kind === 'story' ? (
          <Animated.View entering={FadeIn} style={styles.storyBox}>
            <StoryText parts={visual.parts} size={28} />
          </Animated.View>
        ) : (
          <Equation lines={visual.lines} />
        )
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  holder: { width: '100%', alignItems: 'center', justifyContent: 'center', minHeight: 200 },
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'flex-end', gap: 28 },
  pile: { alignItems: 'center', gap: 8 },
  pileItems: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'flex-end' },
  empty: { fontSize: 20, color: colors.inkSoft },
  badge: { paddingHorizontal: 16, paddingVertical: 4, borderRadius: 999, borderWidth: 3, borderColor: colors.ink },
  badgeText: { fontSize: 24, fontWeight: '800', color: colors.ink },
  tick: { position: 'absolute', width: 60, textAlign: 'center', fontSize: 22, fontWeight: '800', color: colors.ink },
  hopMonkey: { position: 'absolute', left: 0 },
  tally: { position: 'absolute', right: 8, top: 4, fontSize: 20, fontWeight: '800', color: colors.green },
  tree: { alignItems: 'center', gap: 8 },
  treeRow: { flexDirection: 'row', gap: 10, justifyContent: 'center' },
  node: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: colors.ink },
  nodePrime: { backgroundColor: colors.tone.result },
  nodeComposite: { backgroundColor: colors.orangeSoft },
  nodeText: { fontSize: 22, fontWeight: '800', color: colors.ink },
  treeHint: { fontSize: 16, color: colors.inkSoft },
  equation: { alignItems: 'center', gap: 6 },
  eqLine: { fontWeight: '800', color: colors.ink },
  eqEarlier: { fontSize: 24, opacity: 0.55 },
  eqLast: { fontSize: 40, color: colors.greenDark },
  storyBox: { maxWidth: 720, paddingHorizontal: 8 },
  story: { color: colors.ink, fontWeight: '700', textAlign: 'center' },
  storyNumber: {
    color: colors.greenDark,
    fontWeight: '900',
    backgroundColor: colors.banana,
  },
});
