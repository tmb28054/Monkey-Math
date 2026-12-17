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

/** A heart centred on (cx, cy), about 40 * scale wide. */
function heart(cx: number, cy: number, scale: number): string {
  const top = cy - 8 * scale;
  const bottom = cy + 8 * scale;
  const side = 20 * scale;
  const lobe = cy - 18 * scale;
  const dip = cy - 6 * scale;
  return `M${cx} ${bottom} C${cx - side} ${dip}, ${cx - 14 * scale} ${lobe}, ${cx} ${top} C${cx + 14 * scale} ${lobe}, ${cx + side} ${dip}, ${cx} ${bottom} Z`;
}
/** A five point star centred on (cx, cy) with outer radius outer and inner radius inner. */
function starShape(cx: number, cy: number, outer: number, inner: number): string {
  const points: string[] = [];
  for (let i = 0; i < 10; i += 1) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    points.push(`${(cx + radius * Math.cos(angle)).toFixed(1)} ${(cy + radius * Math.sin(angle)).toFixed(1)}`);
  }
  return `M${points.join(' L')} Z`;
}
/** Short rays around a point, for a firework. */
function Burst({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <G>
      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
        <Line
          key={deg}
          x1={x}
          y1={y - 4}
          x2={x}
          y2={y - 11}
          stroke={color}
          strokeWidth={2.5}
          strokeLinecap="round"
          transform={`rotate(${deg} ${x} ${y})`}
        />
      ))}
      <Circle cx={x} cy={y} r={2.5} fill={color} />
    </G>
  );
}
const FEATHERS: ReadonlyArray<readonly [number, string]> = [
  [-60, '#92400E'],
  [-30, '#DC2626'],
  [0, '#F97316'],
  [30, '#EAB308'],
  [60, '#92400E'],
];
const LEAVES: ReadonlyArray<readonly [number, number, number, string]> = [
  [28, 20, -40, '#EA580C'],
  [50, 12, 0, '#DC2626'],
  [72, 20, 40, '#EAB308'],
];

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
    case 'skeleton':
      return (
        <G>
          <Path d="M50 14 L46 22 L51 28" fill="none" stroke="#9CA3AF" strokeWidth={1.5} strokeLinecap="round" />
          <Ellipse cx={38} cy={46} rx={9} ry={10} fill={colors.ink} />
          <Ellipse cx={62} cy={46} rx={9} ry={10} fill={colors.ink} />
          <Circle cx={38} cy={47} r={2} fill="#fff" />
          <Circle cx={62} cy={47} r={2} fill="#fff" />
          <Path d="M50 56 L45 64 L55 64 Z" fill={colors.ink} />
          <Rect x={36} y={71} width={28} height={11} rx={3} fill="#fff" stroke={colors.ink} strokeWidth={2} />
          <Path d="M43 71 L43 82 M50 71 L50 82 M57 71 L57 82 M36 76.5 L64 76.5" stroke={colors.ink} strokeWidth={1.5} />
        </G>
      );
    case 'witchhat':
      return (
        <G>
          <Path d="M32 26 Q44 14 50 0 Q56 14 68 26 Z" fill="#1F2937" />
          <Ellipse cx={50} cy={26} rx={37} ry={6} fill="#111827" />
          <Rect x={36} y={19} width={28} height={6} fill="#A855F7" />
          <Rect x={46} y={18} width={8} height={8} rx={1.5} fill="none" stroke={colors.banana} strokeWidth={2} />
        </G>
      );
    case 'pumpkin':
      return (
        <G>
          <Rect x={47} y={0} width={6} height={7} rx={2} fill="#15803D" />
          <Ellipse cx={50} cy={17} rx={19} ry={12} fill="#F97316" stroke="#C2410C" strokeWidth={2} />
          <Path d="M50 6 Q42 17 50 28 M50 6 Q58 17 50 28" fill="none" stroke="#C2410C" strokeWidth={1.5} />
          <Path d="M39 14 L44 14 L41.5 19 Z M56 14 L61 14 L58.5 19 Z" fill="#7C2D12" />
          <Path d="M42 22 L46 24 L50 22 L54 24 L58 22" fill="none" stroke="#7C2D12" strokeWidth={1.5} strokeLinejoin="round" />
        </G>
      );
    case 'bat':
      return (
        <G>
          <Path d="M45 22 Q38 4 16 8 Q24 13 22 20 Q30 15 34 24 Q40 18 45 22 Z" fill="#374151" stroke="#111827" strokeWidth={1.5} strokeLinejoin="round" />
          <Path d="M55 22 Q62 4 84 8 Q76 13 78 20 Q70 15 66 24 Q60 18 55 22 Z" fill="#374151" stroke="#111827" strokeWidth={1.5} strokeLinejoin="round" />
          <Circle cx={50} cy={20} r={6} fill="#374151" stroke="#111827" strokeWidth={1.5} />
          <Path d="M46 16 L47 11 L50 15 L53 11 L54 16" fill="#374151" stroke="#111827" strokeWidth={1.5} strokeLinejoin="round" />
          <Circle cx={48} cy={20} r={1.2} fill="#FDE047" />
          <Circle cx={52} cy={20} r={1.2} fill="#FDE047" />
        </G>
      );
    case 'newyearhat':
      return (
        <G>
          <Path d="M32 24 L50 1 L68 24 Z" fill="#FBBF24" stroke="#B45309" strokeWidth={2} strokeLinejoin="round" />
          <Path d="M41 13 L59 13 M37 19 L63 19" stroke="#fff" strokeWidth={2.5} />
          <Circle cx={50} cy={3} r={4} fill="#E5E7EB" stroke="#9CA3AF" strokeWidth={1.5} />
          <Path d={starShape(82, 18, 7, 3)} fill="#FDE047" />
        </G>
      );
    case 'tophat':
      return (
        <G>
          <Rect x={33} y={4} width={34} height={22} rx={3} fill="#111827" />
          <Ellipse cx={50} cy={26} rx={28} ry={5} fill="#111827" />
          <Rect x={33} y={18} width={34} height={5} fill={colors.banana} />
          <Path d={starShape(18, 15, 7, 3)} fill="#FDE047" />
        </G>
      );
    case 'confetti':
      return (
        <G>
          <Circle cx={24} cy={12} r={3} fill="#EF4444" />
          <Circle cx={38} cy={6} r={2.5} fill="#3B82F6" />
          <Circle cx={52} cy={12} r={3} fill="#FBBF24" />
          <Circle cx={66} cy={5} r={2.5} fill="#22C55E" />
          <Circle cx={78} cy={14} r={3} fill="#A855F7" />
          <Rect x={30} y={15} width={7} height={3} fill="#EC4899" transform="rotate(-25 33 16)" />
          <Rect x={58} y={20} width={7} height={3} fill="#3B82F6" transform="rotate(30 61 21)" />
          <Path d="M10 40 Q16 30 20 36 Q26 44 30 32" fill="none" stroke="#EF4444" strokeWidth={2.5} strokeLinecap="round" />
          <Path d="M90 40 Q84 30 80 36 Q74 44 70 32" fill="none" stroke="#22C55E" strokeWidth={2.5} strokeLinecap="round" />
        </G>
      );
    case 'heartcrown':
      return (
        <G>
          <Path d={heart(33, 15, 0.7)} fill="#EF4444" stroke="#B91C1C" strokeWidth={1.5} />
          <Path d={heart(67, 15, 0.7)} fill="#EF4444" stroke="#B91C1C" strokeWidth={1.5} />
          <Path d={heart(50, 11, 1)} fill="#F43F5E" stroke="#B91C1C" strokeWidth={1.5} />
        </G>
      );
    case 'heartglasses':
      return (
        <G>
          <Path d={heart(38, 46, 1.1)} fill="#EC4899" fillOpacity={0.75} stroke="#BE185D" strokeWidth={2} />
          <Path d={heart(62, 46, 1.1)} fill="#EC4899" fillOpacity={0.75} stroke="#BE185D" strokeWidth={2} />
          <Line x1={48} y1={44} x2={52} y2={44} stroke="#BE185D" strokeWidth={2.5} />
        </G>
      );
    case 'heartcheeks':
      return (
        <G>
          <Path d={heart(50, 16, 0.9)} fill="#EF4444" stroke="#B91C1C" strokeWidth={1.5} />
          <Path d={heart(26, 62, 0.45)} fill="#F472B6" />
          <Path d={heart(74, 62, 0.45)} fill="#F472B6" />
        </G>
      );
    case 'bunnyears':
      return (
        <G>
          <Ellipse cx={34} cy={14} rx={7} ry={15} fill="#fff" stroke="#D1D5DB" strokeWidth={1.5} transform="rotate(-12 34 28)" />
          <Ellipse cx={34} cy={15} rx={3.5} ry={10} fill="#F9A8D4" transform="rotate(-12 34 28)" />
          <Ellipse cx={66} cy={14} rx={7} ry={15} fill="#fff" stroke="#D1D5DB" strokeWidth={1.5} transform="rotate(12 66 28)" />
          <Ellipse cx={66} cy={15} rx={3.5} ry={10} fill="#F9A8D4" transform="rotate(12 66 28)" />
        </G>
      );
    case 'egg':
      return (
        <G>
          <Ellipse cx={50} cy={15} rx={12} ry={15} fill="#FDE047" stroke="#CA8A04" strokeWidth={1.5} />
          <Path d="M38.5 14 L44 18 L50 12 L56 18 L61.5 14" fill="none" stroke="#EC4899" strokeWidth={2.5} strokeLinejoin="round" />
          <Circle cx={46} cy={7} r={1.8} fill="#3B82F6" />
          <Circle cx={54} cy={7} r={1.8} fill="#3B82F6" />
          <Circle cx={50} cy={24} r={2} fill="#22C55E" />
        </G>
      );
    case 'chick':
      return (
        <G>
          <Circle cx={50} cy={15} r={12} fill="#FDE047" stroke="#CA8A04" strokeWidth={1.5} />
          <Path d="M50 3 Q46 -1 44 3 M50 3 Q54 -1 56 3" fill="none" stroke="#CA8A04" strokeWidth={1.5} strokeLinecap="round" />
          <Circle cx={45} cy={13} r={1.8} fill={colors.ink} />
          <Circle cx={55} cy={13} r={1.8} fill={colors.ink} />
          <Path d="M47 17 L53 17 L50 22 Z" fill="#F97316" />
        </G>
      );
    case 'stripedhat':
      return (
        <G>
          <Rect x={34} y={3} width={32} height={22} fill="#fff" stroke="#E5E7EB" strokeWidth={1} />
          <Rect x={34} y={3} width={6} height={22} fill="#DC2626" />
          <Rect x={46} y={3} width={8} height={22} fill="#DC2626" />
          <Rect x={60} y={3} width={6} height={22} fill="#DC2626" />
          <Rect x={34} y={15} width={32} height={7} fill="#1D4ED8" />
          <Path d={starShape(50, 18.5, 3, 1.3)} fill="#fff" />
          <Ellipse cx={50} cy={25} rx={26} ry={5} fill="#1D4ED8" />
        </G>
      );
    case 'starshades':
      return (
        <G>
          <Path d={starShape(37, 46, 15, 7)} fill="#1D4ED8" stroke="#fff" strokeWidth={1.5} strokeLinejoin="round" />
          <Path d={starShape(63, 46, 15, 7)} fill="#DC2626" stroke="#fff" strokeWidth={1.5} strokeLinejoin="round" />
          <Line x1={47} y1={46} x2={53} y2={46} stroke={colors.ink} strokeWidth={2.5} />
        </G>
      );
    case 'fireworks':
      return (
        <G>
          <Burst x={20} y={16} color="#EF4444" />
          <Burst x={80} y={16} color="#3B82F6" />
          <Burst x={50} y={10} color="#FBBF24" />
        </G>
      );
    case 'pilgrimhat':
      return (
        <G>
          <Path d="M33 24 L36 3 L64 3 L67 24 Z" fill="#1F2937" />
          <Rect x={43} y={15} width={14} height={9} rx={1.5} fill="none" stroke={colors.banana} strokeWidth={2.5} />
          <Ellipse cx={50} cy={25} rx={28} ry={5} fill="#111827" />
        </G>
      );
    case 'turkey':
      return (
        <G>
          {FEATHERS.map(([deg, fill]) => (
            <Ellipse key={deg} cx={50} cy={12} rx={5.5} ry={15} fill={fill} stroke="#451A03" strokeWidth={1} transform={`rotate(${deg} 50 28)`} />
          ))}
        </G>
      );
    case 'leaves':
      return (
        <G>
          {LEAVES.map(([x, y, deg, fill]) => (
            <G key={x} transform={`translate(${x} ${y}) rotate(${deg})`}>
              <Path d="M0 8 Q-10 0 0 -12 Q10 0 0 8 Z" fill={fill} stroke="#7C2D12" strokeWidth={1.2} strokeLinejoin="round" />
              <Path d="M0 8 L0 -8" stroke="#7C2D12" strokeWidth={1.2} />
            </G>
          ))}
        </G>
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
