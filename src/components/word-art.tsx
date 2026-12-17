import { View } from 'react-native';
import Svg, { Ellipse, Path } from 'react-native-svg';

import { colors } from '@/constants/theme';
import { wordById, type Part } from '@/data/words';

type Props = {
  wordId: string;
  fills?: Record<string, string>;
  size?: number;
  detailed?: boolean;
  paper?: boolean;
  onPressPart?: (id: string) => void;
};

function shape(part: Part, fill: string, onPress?: () => void) {
  const shared = {
    id: part.id,
    fill,
    stroke: colors.ink,
    strokeWidth: 5,
    strokeLinejoin: 'round' as const,
    strokeLinecap: 'round' as const,
    onPress,
  };
  if (part.d) return <Path key={part.id} d={part.d} {...shared} />;
  return (
    <Ellipse
      key={part.id}
      cx={part.cx}
      cy={part.cy}
      rx={part.rx ?? part.r}
      ry={part.ry ?? part.r}
      {...shared}
    />
  );
}

export function WordArt({ wordId, fills = {}, size = 220, detailed = true, paper = true, onPressPart }: Props) {
  const word = wordById(wordId);
  const height = size * 0.95;
  return (
    <View style={{ width: size, height, alignSelf: 'center' }}>
      <Svg width={size} height={height} viewBox="0 0 200 190">
        {paper ? <Ellipse cx={100} cy={100} rx={92} ry={86} fill={colors.paper} /> : null}
        {word.parts
          .filter((part) => detailed || !part.detail)
          .map((part) => shape(part, fills[part.id] ?? '#FFFFFF', onPressPart ? () => onPressPart(part.id) : undefined))}
      </Svg>
    </View>
  );
}
