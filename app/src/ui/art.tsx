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
    case 'sunglasses':
      return (
        <G>
          <Rect x={25} y={38} width={23} height={16} rx={7} fill={colors.ink} />
          <Rect x={52} y={38} width={23} height={16} rx={7} fill={colors.ink} />
          <Line x1={48} y1={43} x2={52} y2={43} stroke={colors.ink} strokeWidth={3} />
          <Line x1={30} y1={42} x2={36} y2={42} stroke="#fff" strokeWidth={2} strokeLinecap="round" />
          <Line x1={57} y1={42} x2={63} y2={42} stroke="#fff" strokeWidth={2} strokeLinecap="round" />
        </G>
      );
    case 'partyhat':
      return (
        <G>
          <Path d="M34 22 L50 3 L66 22 Z" fill="#A855F7" stroke="#7E22CE" strokeWidth={2} strokeLinejoin="round" />
          <Path d="M41 14 L59 14 M38 19 L62 19" stroke="#FDE047" strokeWidth={2.5} />
          <Circle cx={50} cy={4} r={3.5} fill="#FDE047" />
        </G>
      );
    case 'bandana':
      return (
        <G>
          <Path d="M17 33 Q50 6 83 33 L80 41 Q50 18 20 41 Z" fill="#D64545" />
          <Circle cx={36} cy={27} r={1.8} fill="#fff" />
          <Circle cx={50} cy={22} r={1.8} fill="#fff" />
          <Circle cx={64} cy={27} r={1.8} fill="#fff" />
          <Path d="M80 36 L95 29 L93 45 Z" fill="#B91C1C" />
        </G>
      );
    case 'headphones':
      return (
        <G>
          <Path d="M15 50 Q50 -12 85 50" fill="none" stroke="#374151" strokeWidth={5} strokeLinecap="round" />
          <Rect x={4} y={40} width={14} height={24} rx={6} fill="#EF4444" />
          <Rect x={82} y={40} width={14} height={24} rx={6} fill="#EF4444" />
        </G>
      );
    case 'wizard':
      return (
        <G>
          <Path d="M27 25 L56 2 L73 25 Z" fill="#4338CA" />
          <Ellipse cx={50} cy={25} rx={31} ry={5} fill="#3730A3" />
          <Circle cx={52} cy={15} r={2.5} fill="#FDE047" />
          <Circle cx={44} cy={20} r={1.5} fill="#FDE047" />
        </G>
      );
    case 'chef':
      return (
        <G>
          <Circle cx={36} cy={13} r={9} fill="#fff" stroke="#D1D5DB" strokeWidth={1.5} />
          <Circle cx={64} cy={13} r={9} fill="#fff" stroke="#D1D5DB" strokeWidth={1.5} />
          <Circle cx={50} cy={10} r={10} fill="#fff" stroke="#D1D5DB" strokeWidth={1.5} />
          <Rect x={32} y={18} width={36} height={11} rx={2} fill="#fff" stroke="#D1D5DB" strokeWidth={1.5} />
        </G>
      );
    case 'cowboy':
      return (
        <G>
          <Path d="M32 25 Q32 6 50 9 Q68 6 68 25 Z" fill="#B45309" />
          <Rect x={32} y={18} width={36} height={4} fill="#78350F" />
          <Ellipse cx={50} cy={25} rx={37} ry={6} fill="#92400E" />
        </G>
      );
    case 'eyepatch':
      return (
        <G>
          <Line x1={16} y1={36} x2={38} y2={43} stroke="#1F2937" strokeWidth={2} />
          <Line x1={38} y1={43} x2={84} y2={36} stroke="#1F2937" strokeWidth={2} />
          <Ellipse cx={38} cy={46} rx={10} ry={9} fill="#1F2937" />
        </G>
      );
    case 'mustache':
      return <Path d="M50 63 Q42 57 32 62 Q36 71 50 65 Q64 71 68 62 Q58 57 50 63 Z" fill="#3B2A1A" />;
    case 'santahat':
      return (
        <G>
          <Path d="M25 27 Q32 2 60 4 Q79 6 85 25 Z" fill="#DC2626" />
          <Rect x={19} y={22} width={62} height={11} rx={5.5} fill="#fff" stroke="#E5E7EB" strokeWidth={1.5} />
          <Circle cx={85} cy={25} r={6.5} fill="#fff" stroke="#E5E7EB" strokeWidth={1.5} />
        </G>
      );
    case 'elfhat':
      return (
        <G>
          <Path d="M29 26 L56 3 L72 26 Z" fill="#16A34A" />
          <Rect x={27} y={22} width={47} height={7} rx={3.5} fill="#DC2626" />
          <Circle cx={56} cy={4} r={4} fill={colors.banana} stroke={colors.bananaDark} strokeWidth={1.5} />
        </G>
      );
    case 'antlers':
      return (
        <G>
          <Path
            d="M32 24 L25 6 M28 15 L18 11 M68 24 L75 6 M72 15 L82 11"
            fill="none"
            stroke="#8B5E3C"
            strokeWidth={4}
            strokeLinecap="round"
          />
          <Circle cx={50} cy={60} r={7} fill="#EF4444" />
          <Circle cx={48} cy={58} r={2} fill="#fff" opacity={0.7} />
        </G>
      );
    case 'holly':
      return (
        <G>
          <Path d="M50 24 Q38 6 20 14 Q28 30 50 24 Z" fill="#15803D" stroke="#14532D" strokeWidth={1.5} />
          <Path d="M50 24 Q62 6 80 14 Q72 30 50 24 Z" fill="#15803D" stroke="#14532D" strokeWidth={1.5} />
          <Circle cx={45} cy={20} r={4.5} fill="#DC2626" />
          <Circle cx={55} cy={20} r={4.5} fill="#DC2626" />
          <Circle cx={50} cy={14} r={4.5} fill="#DC2626" />
        </G>
      );
    case 'scarf':
      return (
        <G>
          <Path d="M20 70 Q50 91 80 70 L84 79 Q50 99 16 79 Z" fill="#DC2626" />
          <Path d="M31 77 L33 86 M46 82 L46 92 M60 81 L62 90" stroke="#fff" strokeWidth={3} />
          <Path d="M64 85 L79 81 L83 96 L68 99 Z" fill="#DC2626" />
          <Path d="M70 91 L81 88" stroke="#fff" strokeWidth={3} />
        </G>
      );
    case 'snowflake':
      return (
        <G>
          <Circle cx={50} cy={13} r={12} fill="#7DD3FC" />
          <Path d="M50 3 L50 23 M41 8 L59 18 M59 8 L41 18" stroke="#fff" strokeWidth={2.5} strokeLinecap="round" />
        </G>
      );
    case 'gingerbread':
      return (
        <G>
          <Circle cx={50} cy={50} r={33} fill="none" stroke="#fff" strokeWidth={2.5} strokeDasharray="5 4" />
          <Path d="M30 37 Q38 31 46 37 M54 37 Q62 31 70 37" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" />
          <Circle cx={26} cy={62} r={4} fill="#F9A8D4" />
          <Circle cx={74} cy={62} r={4} fill="#F9A8D4" />
          <Circle cx={50} cy={86} r={3} fill="#DC2626" />
        </G>
      );
    case 'ornament':
      return (
        <G>
          <Line x1={50} y1={0} x2={50} y2={9} stroke={colors.bananaDark} strokeWidth={2} />
          <Rect x={45.5} y={7} width={9} height={6} rx={1.5} fill={colors.banana} />
          <Circle cx={50} cy={24} r={11} fill="#DC2626" stroke="#991B1B" strokeWidth={1.5} />
          <Path d="M40 22 Q50 30 60 22" fill="none" stroke={colors.banana} strokeWidth={3} />
          <Circle cx={45} cy={19} r={2.2} fill="#fff" opacity={0.75} />
        </G>
      );
    case 'candybow':
      return (
        <G>
          <Path d="M50 18 L35 7 L35 29 Z" fill="#fff" stroke="#DC2626" strokeWidth={2} strokeLinejoin="round" />
          <Path d="M50 18 L65 7 L65 29 Z" fill="#fff" stroke="#DC2626" strokeWidth={2} strokeLinejoin="round" />
          <Path d="M40 12 L40 24 M45 15 L45 21 M60 12 L60 24 M55 15 L55 21" stroke="#DC2626" strokeWidth={3} />
          <Circle cx={50} cy={18} r={5} fill="#DC2626" />
        </G>
      );
    case 'star':
      return (
        <Path
          d="M50 1 L52.9 9 L61.4 9.3 L54.8 14.5 L57.1 22.7 L50 18 L42.9 22.7 L45.2 14.5 L38.6 9.3 L47.1 9 Z"
          fill={colors.banana}
          stroke={colors.bananaDark}
          strokeWidth={1.5}
          strokeLinejoin="round"
        />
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
