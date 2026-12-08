import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { ReactNode } from 'react';
import type { TextStyle, ViewStyle } from 'react-native';
import { headingFont, useUI } from '../../ui';

export const vinyl = {
 wine: '#49202D',
 dark: '#26121B',
 berry: '#713747',
 cream: '#F0DDE0',
 text: '#FDF8F8',
 rose: '#D0A0AA',
 wash: 'rgba(240, 221, 224, 0.12)',
};

export const row = StyleSheet.create({
 center: { flexDirection: 'row', alignItems: 'center' },
 between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});

export function Display({ children, color, size = 38, style }: { children: ReactNode; color?: string; size?: number; style?: TextStyle }) {
 const { colors } = useUI();
 return <Text style={[{ color: color ?? colors.ink, fontFamily: headingFont, fontSize: size, lineHeight: size * 1.12, letterSpacing: -.45 }, style]}>{children}</Text>;
}

export function Caption({ children, color, style }: { children: ReactNode; color?: string; style?: TextStyle }) {
 const { colors } = useUI();
 return <Text style={[{ color: color ?? colors.muted, fontSize: 11, fontWeight: '600', letterSpacing: 1.7 }, style]}>{children}</Text>;
}

export function Pill({ label, onPress, kind = 'solid', record = false, style, disabled = false, selected }: {
 label: string;
 onPress: () => void;
 kind?: 'solid' | 'outline' | 'soft' | 'plain';
 record?: boolean;
 style?: ViewStyle;
 disabled?: boolean;
 selected?: boolean;
}) {
 const { dark, colors } = useUI();
 const lightText = record ? vinyl.cream : colors.ink;
 const darkText = record || dark ? vinyl.wine : vinyl.text;
 const solid = record || dark ? vinyl.cream : vinyl.wine;
 return <Pressable accessibilityRole="button" accessibilityState={{ disabled, selected }} disabled={disabled} onPress={onPress} style={({ pressed }) => [
  styles.pill,
  { backgroundColor: kind === 'solid' ? solid : kind === 'soft' ? (record ? vinyl.wash : colors.wash) : 'transparent',
    borderColor: kind === 'outline' ? (record ? '#F0DDE059' : colors.line) : 'transparent',
    opacity: disabled ? .5 : pressed ? .7 : 1 },
  style,
 ]}><Text style={{ color: kind === 'solid' ? darkText : lightText, fontSize: 15, fontWeight: '600', textAlign: 'center' }}>{label}</Text></Pressable>;
}

export function Link({ label, onPress, record = false, style }: { label: string; onPress: () => void; record?: boolean; style?: ViewStyle }) {
 const { dark } = useUI();
 return <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.link, { opacity: pressed ? .7 : 1 }, style]}>
  <Text style={{ color: record || dark ? vinyl.rose : vinyl.berry, fontSize: 14, fontWeight: '600' }}>{label}</Text>
 </Pressable>;
}

export function Round({ label, icon, onPress, kind = 'soft', record = false, size = 44, selected }: {
 label: string;
 icon: string;
 onPress: () => void;
 kind?: 'soft' | 'clear' | 'solid';
 record?: boolean;
 size?: number;
 selected?: boolean;
}) {
 const { colors } = useUI();
 const color = record ? (kind === 'solid' ? vinyl.wine : selected ? vinyl.text : vinyl.cream) : colors.ink;
 const fill = kind === 'clear' ? 'transparent' : record ? (kind === 'solid' ? vinyl.cream : vinyl.wash) : colors.wash;
 return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected }} onPress={onPress} style={({ pressed }) => [
  styles.round, { minWidth: size, height: size, borderRadius: size / 2, backgroundColor: fill, opacity: pressed ? .65 : 1 },
 ]}><Text style={{ color, fontSize: size >= 66 ? 28 : 23, fontWeight: '600' }}>{icon}</Text></Pressable>;
}

export function RecordPage({ children, style, horizontal = 24 }: { children: ReactNode; style?: ViewStyle; horizontal?: number }) {
 const { dark } = useUI();
 return <ScrollView style={{ flex: 1, backgroundColor: dark ? vinyl.dark : vinyl.wine }}
  contentContainerStyle={[{ flexGrow: 1, paddingHorizontal: horizontal, paddingTop: 20, paddingBottom: 36 }, style]}
  keyboardShouldPersistTaps="handled">
  {children}
 </ScrollView>;
}

export function Back({ label = 'Volver', record = false }: { label?: string; record?: boolean }) {
 const { back } = useUI();
 return <Round label={label} icon={record ? '⌄' : '←'} onPress={back} record={record} />;
}

export function Spacer() { return <View style={{ width: 44 }} />; }

const styles = StyleSheet.create({
 pill: { minHeight: 56, borderWidth: 1, borderRadius: 30, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 8 },
 link: { minHeight: 44, alignItems: 'flex-start', justifyContent: 'center' },
 round: { justifyContent: 'center', alignItems: 'center' },
});
