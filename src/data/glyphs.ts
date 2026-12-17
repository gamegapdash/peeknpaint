import type { Part } from '@/data/words';

export type Glyph =
  | 'mammal'
  | 'bird'
  | 'fish'
  | 'bug'
  | 'reptile'
  | 'fruit'
  | 'food'
  | 'drink'
  | 'vehicle'
  | 'seat'
  | 'clothes'
  | 'tool'
  | 'plant'
  | 'music'
  | 'screen'
  | 'box'
  | 'round'
  | 'nature'
  | 'body';

const PALETTE = ['#E85D4A', '#F6A23C', '#F39A3D', '#4AA3DF', '#6FBF73', '#7A5CFF', '#FF8CB3', '#C9843A', '#79D2FF', '#2ED389', '#FF8A1E', '#C95A6E', '#5B8DEF', '#E8A15A'];
const INK = '#1C1A17';
const PAPER = '#FFFCF7';

function blob(id: string, magic: string, cx: number, cy: number, rx: number, ry: number): Part {
  return { id, magic, cx, cy, rx, ry };
}

export function glyphParts(kind: Glyph, index: number): Part[] {
  const color = PALETTE[index % PALETTE.length]!;
  switch (kind) {
    case 'mammal':
      return [
        blob('earL', color, 58, 52, 22, 24),
        blob('earR', color, 142, 52, 22, 24),
        blob('face', color, 100, 108, 68, 58),
        blob('eyeL', INK, 78, 100, 7, 7),
        blob('eyeR', INK, 122, 100, 7, 7),
        blob('nose', '#C95A6E', 100, 126, 10, 8),
      ];
    case 'bird':
      return [
        blob('body', color, 100, 112, 56, 46),
        blob('wing', PAPER, 118, 112, 28, 18),
        { id: 'beak', magic: '#F6A23C', d: 'M148 104 L178 114 L148 124 Z' },
        blob('eye', INK, 132, 100, 6, 6),
      ];
    case 'fish':
      return [
        blob('body', color, 104, 108, 62, 36),
        { id: 'tail', magic: color, d: 'M40 108 L78 78 L78 138 Z' },
        blob('eye', INK, 138, 100, 6, 6),
      ];
    case 'bug':
      return [
        blob('body', color, 100, 118, 48, 40),
        blob('head', color, 100, 68, 26, 22),
        blob('eyeL', INK, 90, 66, 5, 5),
        blob('eyeR', INK, 110, 66, 5, 5),
      ];
    case 'reptile':
      return [
        blob('body', color, 108, 118, 70, 32),
        blob('head', color, 160, 96, 22, 18),
        blob('eye', INK, 168, 92, 4, 4),
      ];
    case 'fruit':
      return [
        blob('fruit', color, 100, 112, 58, 54),
        { id: 'leaf', magic: '#6FBF73', d: 'M108 52 C132 36 154 58 126 74 C116 64 112 58 108 52 Z' },
      ];
    case 'food':
      return [
        blob('plate', PAPER, 100, 116, 74, 28),
        blob('food', color, 100, 104, 40, 28),
      ];
    case 'drink':
      return [
        { id: 'cup', magic: color, d: 'M62 48 H138 L126 150 H74 Z' },
        { id: 'drink', magic: '#79D2FF', d: 'M70 64 H130 L124 96 H76 Z' },
      ];
    case 'vehicle':
      return [
        { id: 'body', magic: color, d: 'M36 96 H164 V140 H36 Z' },
        { id: 'cabin', magic: PAPER, d: 'M70 68 H130 L146 96 H54 Z' },
        blob('wheelL', INK, 62, 140, 16, 16),
        blob('wheelR', INK, 138, 140, 16, 16),
      ];
    case 'seat':
      return [
        { id: 'back', magic: color, d: 'M48 36 H152 V100 H48 Z' },
        { id: 'seat', magic: color, d: 'M36 96 H164 V132 H36 Z' },
      ];
    case 'clothes':
      return [{ id: 'cloth', magic: color, d: 'M48 48 L100 72 L152 48 L172 88 L140 100 V168 H60 V100 L28 88 Z' }];
    case 'tool':
      return [
        { id: 'handle', magic: '#C9843A', d: 'M88 78 H112 V168 H88 Z' },
        { id: 'head', magic: color, d: 'M48 40 H152 V82 H48 Z' },
      ];
    case 'plant':
      return [
        blob('leafL', '#6FBF73', 72, 78, 28, 36),
        blob('leafR', color, 128, 74, 28, 36),
        { id: 'pot', magic: '#C9843A', d: 'M62 112 H138 L126 168 H74 Z' },
      ];
    case 'music':
      return [
        blob('body', color, 78, 124, 36, 28),
        { id: 'neck', magic: '#3A3531', d: 'M104 36 H124 L112 124 H96 Z' },
      ];
    case 'screen':
      return [
        { id: 'body', magic: INK, d: 'M48 36 H152 V132 H48 Z' },
        { id: 'screen', magic: color, d: 'M58 46 H142 V118 H58 Z' },
      ];
    case 'box':
      return [
        { id: 'box', magic: color, d: 'M40 72 H160 V164 H40 Z' },
        { id: 'lid', magic: PAPER, d: 'M40 72 L100 40 L160 72 Z' },
      ];
    case 'round':
      return [blob('round', color, 100, 104, 64, 64)];
    case 'nature':
      return [
        blob('sun', '#F6A23C', 146, 52, 22, 22),
        { id: 'hill', magic: color, d: 'M16 150 C60 80 140 80 184 150 Z' },
      ];
    case 'body':
      return [
        blob('part', color, 100, 104, 48, 58),
        blob('mark', PAPER, 100, 96, 16, 16),
      ];
    default:
      return [blob('shape', color, 100, 104, 60, 60)];
  }
}
