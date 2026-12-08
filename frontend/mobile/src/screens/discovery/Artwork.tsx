import React from 'react';
import { View } from 'react-native';
import type { Song } from '../../songs';
import { Artwork, useUI } from '../../ui';

const wine = '#49202D';
const berry = '#713747';
const rose = '#A05F70';
const pale = '#F0DDE0';

export function RecordRings({ size, color, center }: { size: number; color: string; center?: string }) {
  return (
    <View pointerEvents="none" style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {[.95, .72, .49, .26].map((ratio, index) => {
        const width = size * ratio;
        return <View key={ratio} style={{ position: 'absolute', width, height: width, borderRadius: width, borderWidth: 1.5, borderColor: color, backgroundColor: index === 3 ? center : undefined, opacity: index === 3 && center ? 1 : .16 + index * .06 }} />;
      })}
    </View>
  );
}

export function DesignCover({ song, size, radius }: { song: Song; size: number; radius: number }) {
  const { colors, dark } = useUI();
  const disc = (diameter: number, left: number, top: number, backgroundColor: string, opacity = 1) => (
    <View key={`${left}:${top}`} style={{ position: 'absolute', width: size * diameter, height: size * diameter, left: size * left, top: size * top, borderRadius: size, backgroundColor, opacity }} />
  );
  let background: string;
  let motif: React.ReactNode;
  switch (song.sign) {
    case '☾':
      background = dark ? colors.blush : berry;
      motif = [disc(.84, .04, .02, pale), disc(.67, .045, .025, berry)];
      break;
    case '✳':
      background = rose;
      motif = [<RecordRings key="rings" size={size * 1.3} color={pale} />, disc(.10, .45, .45, pale)];
      break;
    case '〰':
      background = dark ? pale : wine;
      motif = [-.06, .17, .40, .63, .86, 1.09].map((top) => (
        <View key={top} style={{ position: 'absolute', top: size * top, left: -size * .15, width: size * 1.3, height: size * .045, transform: [{ rotate: '-8deg' }], opacity: .35, backgroundColor: colors.blush }} />
      ));
      break;
    case '✿':
      background = dark ? wine : colors.blush;
      motif = [.18, .62].flatMap((offset) => [disc(.30, offset, .35, pale), disc(.30, .35, offset, pale)]).concat(disc(.16, .42, .42, dark ? colors.blush : wine));
      break;
    case '☼':
      background = dark ? colors.blush : berry;
      motif = [disc(1.22, -.11, .39, pale, .28), disc(.82, .09, .59, pale)];
      break;
    default:
      return <View style={{ width: size, height: size, borderRadius: radius, overflow: 'hidden' }}><Artwork song={song} size={size} /></View>;
  }

  return <View style={{ width: size, height: size, borderRadius: radius, overflow: 'hidden', backgroundColor: background, alignItems: 'center', justifyContent: 'center' }}>{motif}</View>;
}

export function ArtistMotif() {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', right: 14, top: 10, width: 220, height: 220 }}>
      <View style={{ position: 'absolute', left: 20, top: 32, width: 182, height: 182, borderRadius: 91, backgroundColor: pale }} />
      <View style={{ position: 'absolute', left: 16, top: 15, width: 140, height: 140, borderRadius: 70, backgroundColor: berry }} />
    </View>
  );
}
