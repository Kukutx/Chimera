import type { PropsWithChildren, ReactNode } from 'react';
import type { AppColors } from '@prediction/design-tokens';
import { fontSize, interactionOpacity, radius, spacing } from '@prediction/design-tokens';
import { ActivityIndicator, Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { useAppTheme, useThemedStyles } from '../theme';

export function Screen({ children }: PropsWithChildren) {
  const styles = useThemedStyles(createStyles);
  return <SafeAreaView style={styles.screen}>{children}</SafeAreaView>;
}

export function TopBar({ title, left, right }: { title?: string; left?: ReactNode; right?: ReactNode }) {
  const styles = useThemedStyles(createStyles);
  return <View style={styles.topbar}><View style={styles.sideSlot}>{left}</View><Text numberOfLines={1} style={styles.topTitle}>{title}</Text><View style={[styles.sideSlot, styles.sideSlotRight]}>{right}</View></View>;
}

export function IconButton({ icon, label, onPress, badge }: { icon?: ReactNode; label?: string; onPress: () => void; badge?: boolean }) {
  const styles = useThemedStyles(createStyles);
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}>{icon ?? <Text style={styles.iconText}>{label}</Text>}{badge ? <View style={styles.iconBadge} /> : null}</Pressable>;
}

export function Button({ label, onPress, variant = 'primary', disabled = false, loading = false, icon }: { label: string; onPress: () => void; variant?: 'primary' | 'secondary' | 'ghost' | 'yes' | 'no'; disabled?: boolean; loading?: boolean; icon?: ReactNode }) {
  const { colors } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const spinnerColor = variant === 'primary' ? colors.background : variant === 'yes' ? colors.blueStrong : variant === 'no' ? colors.no : colors.text;
  return <Pressable disabled={disabled || loading} accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.button, styles[`button_${variant}`], (pressed || disabled || loading) && styles.buttonDim]}>{loading ? <ActivityIndicator size="small" color={spinnerColor} /> : icon}{!loading ? <Text style={[styles.buttonText, styles[`buttonText_${variant}`]]}>{label}</Text> : null}</Pressable>;
}

export function FilterChip({ label, active = false, onPress }: { label: string; active?: boolean; onPress: () => void }) {
  const styles = useThemedStyles(createStyles);
  return <Pressable accessibilityRole="tab" accessibilityState={{ selected: active }} hitSlop={{ top: 2, bottom: 2, left: 8, right: 8 }} onPress={onPress} style={({ pressed }) => [styles.tab, pressed && styles.pressed]}><Text style={[styles.tabText, active && styles.tabTextActive]}>{label}</Text><View style={[styles.tabIndicator, active && styles.tabIndicatorActive]} /></Pressable>;
}

export function Panel({ children, padded = true }: PropsWithChildren<{ padded?: boolean }>) {
  const styles = useThemedStyles(createStyles);
  return <View style={[styles.panel, padded && styles.panelPadded]}>{children}</View>;
}

export function SectionTitle({ children }: PropsWithChildren) {
  const styles = useThemedStyles(createStyles);
  return <Text style={styles.sectionTitle}>{children}</Text>;
}

export function BrandMark({ size = 28 }: { size?: number }) {
  const { colors } = useAppTheme();
  return <View style={{ width: size, height: size, borderRadius: Math.max(5, Math.round(size * .18)), backgroundColor: colors.text, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: colors.background, fontSize: Math.round(size * .44), fontWeight: '900', letterSpacing: -0.8 }}>N</Text></View>;
}

export function Avatar({ label, size = 36 }: { label: string; size?: number }) {
  const styles = useThemedStyles(createStyles);
  return <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}><Text style={styles.avatarText}>{label.slice(0, 1).toUpperCase()}</Text></View>;
}

export function Badge({ label, tone = 'neutral' }: { label: string; tone?: 'neutral' | 'yes' | 'no' | 'success' | 'warning' }) {
  const styles = useThemedStyles(createStyles);
  return <View style={[styles.badge, styles[`badge_${tone}`]]}><Text style={[styles.badgeText, styles[`badgeText_${tone}`]]}>{label}</Text></View>;
}

export function Skeleton({ height = 18, width = '100%', radiusValue = radius.sm }: { height?: number; width?: number | `${number}%`; radiusValue?: number }) {
  const styles = useThemedStyles(createStyles);
  return <View style={[styles.skeleton, { height, width, borderRadius: radiusValue }]} />;
}

export function EmptyState({ icon, title, body, actionLabel, onAction }: { icon?: ReactNode; title: string; body: string; actionLabel?: string; onAction?: () => void }) {
  const styles = useThemedStyles(createStyles);
  return <View style={styles.empty}>{icon}<Text style={styles.emptyTitle}>{title}</Text><Text style={styles.emptyBody}>{body}</Text>{actionLabel && onAction ? <Button label={actionLabel} onPress={onAction} variant="secondary" /> : null}</View>;
}

function createStyles(colors: AppColors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    topbar: { minHeight: 56, paddingHorizontal: spacing.lg, flexDirection: 'row', alignItems: 'center', borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border, backgroundColor: colors.surface },
    sideSlot: { width: 76, minHeight: 40, justifyContent: 'center' },
    sideSlotRight: { alignItems: 'flex-end' },
    topTitle: { flex: 1, paddingHorizontal: 8, color: colors.text, fontSize: fontSize.section, fontWeight: '800', textAlign: 'center' },
    iconButton: { width: 38, height: 38, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', position: 'relative' },
    iconText: { color: colors.text, fontSize: 18, fontWeight: '700' },
    iconBadge: { position: 'absolute', top: 7, right: 7, width: 7, height: 7, borderRadius: 4, backgroundColor: colors.no, borderWidth: 1.5, borderColor: colors.surface },
    pressed: { opacity: interactionOpacity.pressed },
    button: { minHeight: 46, borderRadius: radius.md, paddingHorizontal: spacing.lg, flexDirection: 'row', gap: spacing.sm, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
    button_primary: { backgroundColor: colors.text, borderColor: colors.text },
    button_secondary: { backgroundColor: colors.surface, borderColor: colors.borderStrong },
    button_ghost: { backgroundColor: 'transparent', borderColor: 'transparent' },
    button_yes: { backgroundColor: colors.yesBg, borderColor: colors.yesBorder },
    button_no: { backgroundColor: colors.noBg, borderColor: colors.noBorder },
    buttonText: { fontSize: fontSize.body, fontWeight: '800' },
    buttonText_primary: { color: colors.background },
    buttonText_secondary: { color: colors.text },
    buttonText_ghost: { color: colors.textSecondary },
    buttonText_yes: { color: colors.blueStrong },
    buttonText_no: { color: colors.no },
    buttonDim: { opacity: interactionOpacity.disabled },
    tab: { minHeight: 40, paddingHorizontal: 1, marginRight: 22, justifyContent: 'flex-end' },
    tabText: { color: colors.textMuted, fontSize: 13, fontWeight: '600', paddingBottom: 8 },
    tabTextActive: { color: colors.text, fontWeight: '800' },
    tabIndicator: { height: 2, borderRadius: 2, backgroundColor: 'transparent' },
    tabIndicatorActive: { backgroundColor: colors.text },
    panel: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg },
    panelPadded: { padding: spacing.md },
    sectionTitle: { color: colors.text, fontSize: fontSize.section, fontWeight: '800' },
    avatar: { backgroundColor: colors.surfaceMuted, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
    avatarText: { color: colors.textSecondary, fontSize: 12, fontWeight: '800' },
    badge: { alignSelf: 'flex-start', borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 4 },
    badge_neutral: { backgroundColor: colors.surfaceMuted },
    badge_yes: { backgroundColor: colors.yesBg },
    badge_no: { backgroundColor: colors.noBg },
    badge_success: { backgroundColor: colors.successBg },
    badge_warning: { backgroundColor: colors.warningBg },
    badgeText: { fontSize: 10, fontWeight: '800' },
    badgeText_neutral: { color: colors.textSecondary },
    badgeText_yes: { color: colors.blueStrong },
    badgeText_no: { color: colors.no },
    badgeText_success: { color: colors.success },
    badgeText_warning: { color: colors.warning },
    skeleton: { backgroundColor: colors.surfaceMuted },
    empty: { minHeight: 200, padding: spacing.xxl, alignItems: 'center', justifyContent: 'center', gap: 8 },
    emptyTitle: { color: colors.text, fontSize: 15, fontWeight: '800', textAlign: 'center', marginTop: 4 },
    emptyBody: { color: colors.textMuted, fontSize: 12, lineHeight: 18, textAlign: 'center', maxWidth: 280, marginBottom: 6 },
  });
}
