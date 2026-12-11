import React from 'react';
import Svg, { Circle, Ellipse, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { eyeShift } from '../intro/motion';
import { Avatar } from './avatars';
import { colors } from './theme';

export type Mood = 'happy' | 'cheer' | 'kind' | 'think';

interface MonkeyProps {
  avatar: Avatar;
  size?: number;
  mood?: Mood;
  /** Cartoon style: a dark outline around the head and ears. */
  outline?: boolean;
  /** Where the eyes look, from -1 (left) to 1 (right). */
  look?: number;
  /** Eyes shut, for a blink. */
  blink?: boolean;
}

function Mouth({ mood }: { mood: Mood }) {
  switch (mood) {
    case 'cheer':
      return <Path d="M36 66 Q50 90 64 66 Z" fill="#C0392B" stroke={colors.ink} strokeWidth={2} />;
    case 'kind':
      // A soft, small smile. A wrong answer should never get a frown.
      return <Path d="M41 68 Q50 74 59 68" fill="none" stroke={colors.ink} strokeWidth={2.5} strokeLinecap="round" />;
    case 'think':
      return <Circle cx={50} cy={71} r={3.5} fill={colors.ink} />;
    default:
      return <Path d="M37 67 Q50 80 63 67" fill="none" stroke={colors.ink} strokeWidth={2.5} strokeLinecap="round" />;
  }
}

function Accessory({ kind }: { kind: Avatar['accessory'] }) {
  switch (kind) {
    case 'bow':
      return (
        <G>
          <Path d="M50 18 L36 8 L36 28 Z" fill="#FF6FA5" />
          <Path d="M50 18 L64 8 L64 28 Z" fill="#FF6FA5" />
          <Circle cx={50} cy={18} r={5} fill="#E0457F" />
        </G>
      );
    case 'cap':
      return (
        <G>
          <Path d="M20 30 Q50 -2 80 30 Z" fill="#3B82F6" />
          <Rect x={50} y={26} width={36} height={7} rx={3} fill="#2563EB" />
        </G>
      );
    case 'glasses':
      return (
        <G>
          <Circle cx={38} cy={46} r={10} fill="none" stroke={colors.ink} strokeWidth={2.5} />
          <Circle cx={62} cy={46} r={10} fill="none" stroke={colors.ink} strokeWidth={2.5} />
          <Line x1={48} y1={46} x2={52} y2={46} stroke={colors.ink} strokeWidth={2.5} />
        </G>
      );
    case 'flower':
      return (
        <G>
          {[0, 72, 144, 216, 288].map((deg) => (
            <Ellipse
              key={deg}
              cx={72}
              cy={20}
              rx={4}
              ry={7}
              fill="#FF8FB1"
              transform={`rotate(${deg} 72 20) translate(0 -7)`}
            />
          ))}
          <Circle cx={72} cy={20} r={4} fill={colors.banana} />
        </G>
      );
    case 'crown':
      return (
        <Path d="M30 22 L34 6 L42 16 L50 4 L58 16 L66 6 L70 22 Z" fill={colors.banana} stroke={colors.bananaDark} strokeWidth={2} />
      );
    default:
      return null;
  }
}

/** A monkey face. Drawn in code so it scales to any size. */
export function Monkey({ avatar, size = 120, mood = 'happy', outline = false, look = 0, blink = false }: MonkeyProps) {
  // Kind brows rise towards the middle: gentle and caring. Brows that dip towards the middle look cross.
  const eyebrow = mood === 'kind' ? 'M31 39 L44 35 M69 39 L56 35' : null;
  const line = outline ? { stroke: colors.ink, strokeWidth: 3 } : {};
  const dx = eyeShift(look);
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Circle cx={14} cy={50} r={12} fill={avatar.fur} {...line} />
      <Circle cx={14} cy={50} r={6} fill={avatar.belly} />
      <Circle cx={86} cy={50} r={12} fill={avatar.fur} {...line} />
      <Circle cx={86} cy={50} r={6} fill={avatar.belly} />
      <Circle cx={50} cy={50} r={36} fill={avatar.fur} {...line} />
      <Ellipse cx={50} cy={60} rx={26} ry={22} fill={avatar.belly} />
      {blink ? (
        <>
          <Path d="M32 47 Q38 52 44 47" fill="none" stroke={colors.ink} strokeWidth={3} strokeLinecap="round" />
          <Path d="M56 47 Q62 52 68 47" fill="none" stroke={colors.ink} strokeWidth={3} strokeLinecap="round" />
        </>
      ) : avatar.accessory !== 'glasses' ? (
        <>
          <Circle cx={38 + dx} cy={46} r={5} fill={colors.ink} />
          <Circle cx={62 + dx} cy={46} r={5} fill={colors.ink} />
          <Circle cx={39.5 + dx} cy={44.5} r={1.8} fill="#fff" />
          <Circle cx={63.5 + dx} cy={44.5} r={1.8} fill="#fff" />
        </>
      ) : (
        <>
          <Circle cx={38 + dx} cy={46} r={4} fill={colors.ink} />
          <Circle cx={62 + dx} cy={46} r={4} fill={colors.ink} />
        </>
      )}
      {eyebrow ? <Path d={eyebrow} stroke={colors.ink} strokeWidth={2.5} strokeLinecap="round" /> : null}
      <Circle cx={46} cy={59} r={1.8} fill={colors.ink} />
      <Circle cx={54} cy={59} r={1.8} fill={colors.ink} />
      <Mouth mood={mood} />
      <Accessory kind={avatar.accessory} />
    </Svg>
  );
}
const BANANA_PATH = 'M6 28 C 8 10, 26 4, 36 8 C 28 10, 16 16, 14 30 C 12 34, 7 33, 6 28 Z';

interface BananaProps {
  size?: number;
  /** A crossed-out banana is dimmed and marked with a red X. */
  crossed?: boolean;
}

export function Banana({ size = 44, crossed = false }: BananaProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 44 44" opacity={crossed ? 0.45 : 1}>
      <Path d={BANANA_PATH} fill={colors.banana} stroke={colors.bananaDark} strokeWidth={2} strokeLinejoin="round" />
      <Path d="M34 6 L38 4" stroke={colors.brown} strokeWidth={3} strokeLinecap="round" />
      {crossed ? (
        <>
          <Line x1={6} y1={6} x2={38} y2={38} stroke="#D64545" strokeWidth={4} strokeLinecap="round" />
          <Line x1={38} y1={6} x2={6} y2={38} stroke="#D64545" strokeWidth={4} strokeLinecap="round" />
        </>
      ) : null}
    </Svg>
  );
}

/** A bunch of ten bananas. */
export function Bunch({ size = 64 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <G transform="translate(4 8) scale(1.0)">
        <Path d={BANANA_PATH} fill={colors.banana} stroke={colors.bananaDark} strokeWidth={2} />
      </G>
      <G transform="translate(12 14) scale(1.0)">
        <Path d={BANANA_PATH} fill={colors.banana} stroke={colors.bananaDark} strokeWidth={2} />
      </G>
      <G transform="translate(20 20) scale(1.0)">
        <Path d={BANANA_PATH} fill={colors.banana} stroke={colors.bananaDark} strokeWidth={2} />
      </G>
      <Rect x={34} y={6} width={14} height={8} rx={3} fill={colors.brown} />
      <Circle cx={46} cy={46} r={13} fill={colors.green} />
      <SvgText x={46} y={51} fontSize={14} fontWeight="bold" fill="#fff" textAnchor="middle">
        10
      </SvgText>
    </Svg>
  );
}
