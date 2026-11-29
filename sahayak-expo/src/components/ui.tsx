import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from 'react-native';
import type { PlanAction } from '../planner/planner';
import { useTheme } from '../theme/tokens';
import { AppIcon, type IconName } from './AppIcon';

export type ButtonVariant = 'primary' | 'danger' | 'outline' | 'ghost';

export function Button({
  children,
  onPress,
  variant = 'primary',
  disabled = false,
  icon,
  style,
}: {
  children: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  icon?: IconName;
  style?: ViewStyle;
}) {
  const { palette } = useTheme();
  const bg =
    variant === 'primary'
      ? palette.ink
      : variant === 'danger'
        ? palette.danger
        : variant === 'outline'
          ? palette.field
          : 'transparent';
  const textColor =
    variant === 'primary' || variant === 'danger' ? palette.white : palette.ink;
  const borderColor =
    variant === 'outline' ? palette.ink : 'transparent';

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.btn,
        {
          backgroundColor: variant === 'primary' ? palette.ink : bg,
          borderColor,
          borderWidth: variant === 'outline' ? 1.5 : 0,
          opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      {icon ? <AppIcon name={icon} size={18} color={variant === 'primary' ? palette.alabaster : textColor} /> : null}
      <Text
        style={[
          styles.btnText,
          { color: variant === 'primary' ? palette.alabaster : textColor },
        ]}
      >
        {children}
      </Text>
    </Pressable>
  );
}

export function Card({
  children,
  variant = 'plain',
  style,
  onPress,
}: {
  children: React.ReactNode;
  variant?: 'plain' | 'warn' | 'lavender' | 'sky';
  style?: ViewStyle;
  onPress?: () => void;
}) {
  const { palette } = useTheme();
  const bg =
    variant === 'warn'
      ? palette.warnFill
      : variant === 'lavender'
        ? palette.lavender
        : variant === 'sky'
          ? palette.sky
          : palette.field;
  const border =
    variant === 'warn'
      ? 'rgba(138, 83, 0, 0.28)'
      : variant === 'plain'
        ? palette.hairline
        : 'transparent';

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.card,
          { backgroundColor: bg, borderColor: border, opacity: pressed ? 0.92 : 1 },
          style,
        ]}
      >
        {children}
      </Pressable>
    );
  }

  return (
    <View style={[styles.card, { backgroundColor: bg, borderColor: border }, style]}>
      {children}
    </View>
  );
}

export type PillKind = 'danger' | 'watch' | 'safe' | 'synced' | 'waiting' | 'offline';

export function StatusPill({
  kind,
  label,
}: {
  kind: PillKind;
  label: string;
}) {
  const { palette } = useTheme();
  const bg =
    kind === 'danger'
      ? palette.danger
      : kind === 'watch' || kind === 'waiting'
        ? palette.warnFill
        : kind === 'safe' || kind === 'synced'
          ? palette.sky
          : palette.container;
  const fg =
    kind === 'danger'
      ? palette.white
      : kind === 'watch' || kind === 'waiting'
        ? palette.watch
        : kind === 'safe' || kind === 'synced'
          ? palette.safe
          : palette.muted;
  const dot =
    kind === 'synced'
      ? palette.safe
      : kind === 'waiting'
        ? palette.watch
        : kind === 'offline'
          ? palette.muted
          : null;

  return (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      {dot ? <View style={[styles.pillDot, { backgroundColor: dot }]} /> : null}
      <Text style={[styles.pillText, { color: fg }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

export function Notice({
  tone = 'lavender',
  icon = 'info',
  children,
}: {
  tone?: 'lavender' | 'sky' | 'warn';
  icon?: IconName;
  children: React.ReactNode;
}) {
  const { palette } = useTheme();
  const bg =
    tone === 'warn' ? palette.warnFill : tone === 'sky' ? palette.sky : palette.lavender;
  const fg = tone === 'warn' ? palette.watch : palette.ink;
  return (
    <View style={[styles.notice, { backgroundColor: bg }]}>
      <AppIcon name={icon} size={18} color={fg} />
      <Text style={[styles.noticeText, { color: palette.ink }]}>{children}</Text>
    </View>
  );
}

export type InitialsTone = 'anc' | 'newborn' | 'postnatal' | 'child';

export function getInitials(name: string): string {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
}

export function Initials({ name, tone = 'anc' }: { name: string; tone?: InitialsTone }) {
  const { palette } = useTheme();
  const bg =
    tone === 'newborn'
      ? palette.pink
      : tone === 'postnatal'
        ? palette.lavender
        : tone === 'child'
          ? palette.sky
          : palette.sand;

  return (
    <View style={[styles.initials, { backgroundColor: bg }]}>
      <Text style={[styles.initialsText, { color: palette.ink }]}>{getInitials(name)}</Text>
    </View>
  );
}

export function planActionTone(action: PlanAction): InitialsTone {
  if (action === 'newborn') return 'newborn';
  if (action === 'postnatal') return 'postnatal';
  if (action === 'child' || action === 'vaccine') return 'child';
  return 'anc';
}

export function planActionLabel(action: PlanAction): string {
  if (action === 'anc') return 'Pregnancy';
  if (action === 'newborn') return 'Newborn';
  if (action === 'postnatal') return 'Mother';
  if (action === 'child' || action === 'vaccine') return 'Child';
  if (action === 'referral_followup') return 'Referral';
  return 'Alert';
}

export function BottomModal({
  visible,
  title,
  onClose,
  children,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const { palette } = useTheme();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.modalSheet, { backgroundColor: palette.alabaster, borderColor: palette.hairline }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: palette.ink }]}>{title}</Text>
            <Pressable
              onPress={onClose}
              style={[styles.modalClose, { backgroundColor: palette.container }]}
              accessibilityLabel="Close"
            >
              <AppIcon name="close" size={18} color={palette.ink} />
            </Pressable>
          </View>
          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  btn: {
    minHeight: 50,
    borderRadius: 14,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  btnText: {
    fontSize: 15,
    fontWeight: '700',
  },
  card: {
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
  },
  pill: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  pillDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  pillText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  notice: {
    borderRadius: 14,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  noticeText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
  },
  initials: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialsText: {
    fontSize: 14,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.42)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    maxHeight: '85%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 28,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 19,
    fontWeight: '700',
  },
  modalClose: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
