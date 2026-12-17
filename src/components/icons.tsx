import { View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

export function SpeakerIcon({ color = '#fff', size = 22 }: { color?: string; size?: number }) {
  return (
    <View style={{ width: size, height: size }}>
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M4 9.2v5.6h3.6L13 19.2V4.8L7.6 9.2H4Z" fill={color} />
      <Path d="M16.2 8.4a4.6 4.6 0 0 1 0 7.2" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
      <Path d="M18.6 6.1a8 8 0 0 1 0 11.8" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
    </Svg>
    </View>
  );
}

export function GridIcon({ color = '#1C1A17', size = 24 }: { color?: string; size?: number }) {
  return (
    <View style={{ width: size, height: size }}>
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x="3.5" y="3.5" width="7" height="7" rx="2" stroke={color} strokeWidth={2.2} />
      <Rect x="13.5" y="3.5" width="7" height="7" rx="2" stroke={color} strokeWidth={2.2} />
      <Rect x="3.5" y="13.5" width="7" height="7" rx="2" stroke={color} strokeWidth={2.2} />
      <Rect x="13.5" y="13.5" width="7" height="7" rx="2" stroke={color} strokeWidth={2.2} />
    </Svg>
    </View>
  );
}

export function CameraIcon({ color = '#1C1A17', size = 24 }: { color?: string; size?: number }) {
  return (
    <View style={{ width: size, height: size }}>
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M8 8.2 9.1 6h5.8L16 8.2h1.6A1.8 1.8 0 0 1 19.4 10v7.2a1.8 1.8 0 0 1-1.8 1.8H6.4a1.8 1.8 0 0 1-1.8-1.8V10a1.8 1.8 0 0 1 1.8-1.8H8Z" stroke={color} strokeWidth={2.2} strokeLinejoin="round" />
      <Circle cx={12} cy={13.2} r={2.4} stroke={color} strokeWidth={2.2} />
    </Svg>
    </View>
  );
}

export function AlbumIcon({ color = '#1C1A17', size = 24 }: { color?: string; size?: number }) {
  return (
    <View style={{ width: size, height: size }}>
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x="3.5" y="6.5" width="13" height="12" rx="2.2" stroke={color} strokeWidth={2.2} />
      <Path d="M8 6.4V5.2A1.7 1.7 0 0 1 9.7 3.5h9A1.7 1.7 0 0 1 20.4 5.2v9a1.7 1.7 0 0 1-1.7 1.7H17" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
    </Svg>
    </View>
  );
}

export function MicIcon({ color = '#1C1A17', size = 24 }: { color?: string; size?: number }) {
  return (
    <View style={{ width: size, height: size }}>
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x="9" y="3.5" width="6" height="10" rx="3" stroke={color} strokeWidth={2.2} />
      <Path d="M7 11.2a5 5 0 0 0 10 0M12 16.2v3.3" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
    </Svg>
    </View>
  );
}
