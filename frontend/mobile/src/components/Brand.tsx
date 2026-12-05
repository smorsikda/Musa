import React from 'react';
import { Text, View } from 'react-native';
import type { Palette } from '../theme';

export function Brand({ small = false, colors }: { small?: boolean; colors: Palette }) {
  const z = small ? 34 : 44;
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
    <View style={{ width: z, height: z, borderRadius: z * .3, backgroundColor: colors.wine, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: '72%', height: '72%', borderRadius: 40, backgroundColor: colors.blush, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-evenly' }}>
        <View style={{ width: 2, height: '45%', backgroundColor: colors.wine }} /><View style={{ width: 2, height: '90%', backgroundColor: colors.wine }} /><View style={{ width: 2, height: '60%', backgroundColor: colors.wine }} />
      </View>
    </View>
    {!small && <Text style={{ color: colors.ink, fontSize: 25, fontWeight: '800', letterSpacing: -1 }}>musa</Text>}
  </View>;
}
