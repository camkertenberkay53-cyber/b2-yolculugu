// Core UI kit: Text, Screen, Card, Button, Chip, ProgressBar, Row, Divider, etc.
import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, type ComponentProps, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Switch,
  Text as RNText,
  TextInput,
  View,
  type PressableProps,
  type ScrollViewProps,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { tapHaptic } from '@/services/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space, type, type TypeVariant } from '@/theme/tokens';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function Icon({ name, size = 22, color, style }: { name: IconName; size?: number; color?: string; style?: StyleProp<TextStyle> }) {
  const { c } = useTheme();
  return <Ionicons name={name} size={size} color={color ?? c.text} style={style} />;
}

export function Text({
  v = 'body',
  color,
  muted,
  center,
  style,
  ...rest
}: TextProps & { v?: TypeVariant; color?: string; muted?: boolean; center?: boolean }) {
  const { c } = useTheme();
  return (
    <RNText
      {...rest}
      style={[type[v], { color: color ?? (muted ? c.textMuted : c.text) }, center && { textAlign: 'center' }, style]}
    />
  );
}

export function Screen({
  children,
  scroll = true,
  padded = true,
  style,
  contentStyle,
  bottomInset = true,
  ...rest
}: ScrollViewProps & { children: ReactNode; scroll?: boolean; padded?: boolean; contentStyle?: StyleProp<ViewStyle>; bottomInset?: boolean }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const pad: ViewStyle = padded ? { paddingHorizontal: space.lg, paddingTop: space.lg } : {};
  if (!scroll)
    return <View style={[{ flex: 1, backgroundColor: c.bg }, pad, style as StyleProp<ViewStyle>, contentStyle]}>{children}</View>;
  return (
    <ScrollView
      style={[{ flex: 1, backgroundColor: c.bg }, style]}
      contentContainerStyle={[pad, { paddingBottom: (bottomInset ? insets.bottom : 0) + space.xxxl }, contentStyle]}
      keyboardShouldPersistTaps="handled"
      {...rest}>
      {children}
    </ScrollView>
  );
}

export function Card({
  children,
  style,
  onPress,
  tone = 'surface',
  padded = true,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  tone?: 'surface' | 'outline' | 'primary' | 'plain';
  padded?: boolean;
}) {
  const { c } = useTheme();
  const base: ViewStyle = {
    borderRadius: radius.lg,
    padding: padded ? space.lg : 0,
    backgroundColor: tone === 'surface' ? c.surface : tone === 'primary' ? c.primarySoft : c.bg,
    borderWidth: tone === 'outline' ? 1 : 0,
    borderColor: c.border,
  };
  if (!onPress) return <View style={[base, style]}>{children}</View>;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [base, { opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.99 : 1 }] }, style]}>
      {children}
    </Pressable>
  );
}

type ButtonKind = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';

export function Button({
  title,
  onPress,
  kind = 'primary',
  icon,
  disabled,
  loading,
  small,
  style,
  full = true,
  haptic = true,
}: {
  title: string;
  onPress?: () => void;
  /** Light vibration on touch (default on). */
  haptic?: boolean;
  kind?: ButtonKind;
  icon?: IconName;
  disabled?: boolean;
  loading?: boolean;
  small?: boolean;
  style?: StyleProp<ViewStyle>;
  full?: boolean;
}) {
  const { c } = useTheme();
  const bg: Record<ButtonKind, string> = {
    primary: c.primary,
    secondary: c.surfaceAlt,
    ghost: 'transparent',
    danger: c.danger,
    success: c.success,
  };
  const fg: Record<ButtonKind, string> = {
    primary: c.onPrimary,
    secondary: c.text,
    ghost: c.primary,
    danger: '#FFFFFF',
    success: kind === 'success' && c.success === '#4ADE80' ? '#0B2915' : '#FFFFFF',
  };
  const scale = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Animated.View style={[full && { alignSelf: 'stretch' }, anim, style]}>
      <Pressable
        accessibilityRole="button"
        disabled={disabled || loading}
        onPress={onPress}
        onPressIn={() => {
          scale.value = withSpring(0.97, { damping: 20, stiffness: 400 });
          if (haptic) void tapHaptic();
        }}
        onPressOut={() => (scale.value = withSpring(1, { damping: 20, stiffness: 400 }))}
        style={{
          backgroundColor: bg[kind],
          opacity: disabled ? 0.45 : 1,
          borderRadius: radius.md,
          paddingVertical: small ? space.sm : 14,
          paddingHorizontal: small ? space.md : space.lg,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: space.sm,
          minHeight: small ? 36 : 50,
        }}>
        {loading ? (
          <ActivityIndicator color={fg[kind]} />
        ) : (
          <>
            {icon && <Icon name={icon} size={small ? 16 : 20} color={fg[kind]} />}
            <Text v={small ? 'smallStrong' : 'bodyStrong'} color={fg[kind]}>
              {title}
            </Text>
          </>
        )}
      </Pressable>
    </Animated.View>
  );
}

export function IconButton({
  name,
  onPress,
  size = 22,
  color,
  bg,
  label,
  style,
}: {
  name: IconName;
  onPress?: () => void;
  size?: number;
  color?: string;
  bg?: string;
  label: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [
        {
          width: size + 18,
          height: size + 18,
          borderRadius: (size + 18) / 2,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: bg ?? 'transparent',
          opacity: pressed ? 0.6 : 1,
        },
        style,
      ]}>
      <Icon name={name} size={size} color={color ?? c.text} />
    </Pressable>
  );
}

export function Chip({
  label,
  selected,
  onPress,
  color,
  icon,
  small,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  color?: string;
  icon?: IconName;
  small?: boolean;
}) {
  const { c } = useTheme();
  const fg = selected ? c.onPrimary : (color ?? c.textMuted);
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: small ? 8 : 12,
        paddingVertical: small ? 3 : 6,
        borderRadius: radius.pill,
        backgroundColor: selected ? c.primary : c.surfaceAlt,
      }}>
      {icon && <Icon name={icon} size={small ? 12 : 14} color={fg} />}
      <Text v={small ? 'caption' : 'smallStrong'} color={fg}>
        {label}
      </Text>
    </Pressable>
  );
}

export function Pill({ label, fg, bg }: { label: string; fg: string; bg: string }) {
  return (
    <View style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.pill, backgroundColor: bg, alignSelf: 'flex-start' }}>
      <Text v="caption" color={fg}>
        {label}
      </Text>
    </View>
  );
}

export function ProgressBar({ value, color, height = 8, track }: { value: number; color?: string; height?: number; track?: string }) {
  const { c } = useTheme();
  const w = useSharedValue(0);
  useEffect(() => {
    w.value = withTiming(Math.max(0, Math.min(1, value)), { duration: 500 });
  }, [value, w]);
  const anim = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }));
  return (
    <View style={{ height, borderRadius: height / 2, backgroundColor: track ?? c.surfaceAlt, overflow: 'hidden' }}>
      <Animated.View style={[{ height, borderRadius: height / 2, backgroundColor: color ?? c.primary }, anim]} />
    </View>
  );
}

export function Row({ children, gap = space.sm, style, center = true }: { children: ReactNode; gap?: number; style?: StyleProp<ViewStyle>; center?: boolean }) {
  return <View style={[{ flexDirection: 'row', alignItems: center ? 'center' : 'flex-start', gap }, style]}>{children}</View>;
}

export function Spacer({ h = space.lg }: { h?: number }) {
  return <View style={{ height: h }} />;
}

export function Divider() {
  const { c } = useTheme();
  return <View style={{ height: 1, backgroundColor: c.border, marginVertical: space.md }} />;
}

export function SectionTitle({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  const { c } = useTheme();
  return (
    <Row style={{ justifyContent: 'space-between', marginTop: space.xl, marginBottom: space.md }}>
      <Text v="h3">{title}</Text>
      {action && (
        <Pressable onPress={onAction} hitSlop={8}>
          <Text v="smallStrong" color={c.primary}>
            {action}
          </Text>
        </Pressable>
      )}
    </Row>
  );
}

export function ListItem({
  title,
  subtitle,
  icon,
  iconColor,
  iconBg,
  right,
  onPress,
  chevron = !!onPress,
}: {
  title: string;
  subtitle?: string;
  icon?: IconName;
  iconColor?: string;
  iconBg?: string;
  right?: ReactNode;
  onPress?: () => void;
  chevron?: boolean;
}) {
  const { c } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md, opacity: pressed ? 0.7 : 1 })}>
      {icon && (
        <View style={{ width: 38, height: 38, borderRadius: radius.md, backgroundColor: iconBg ?? c.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={icon} size={20} color={iconColor ?? c.text} />
        </View>
      )}
      <View style={{ flex: 1 }}>
        <Text v="bodyStrong" numberOfLines={2}>
          {title}
        </Text>
        {subtitle ? (
          <Text v="small" muted numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
      {chevron && <Icon name="chevron-forward" size={18} color={c.textFaint} />}
    </Pressable>
  );
}

export function ToggleRow({ title, subtitle, value, onChange }: { title: string; subtitle?: string; value: boolean; onChange: (v: boolean) => void }) {
  const { c } = useTheme();
  return (
    <Row style={{ paddingVertical: space.sm }} gap={space.md}>
      <View style={{ flex: 1 }}>
        <Text v="bodyStrong">{title}</Text>
        {subtitle ? (
          <Text v="small" muted>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: c.primary, false: c.surfaceAlt }} thumbColor="#FFFFFF" />
    </Row>
  );
}

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: { label: string; value: T }[];
  value: T;
  onChange: (v: T) => void;
}) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', backgroundColor: c.surfaceAlt, borderRadius: radius.md, padding: 3 }}>
      {options.map((o) => {
        const sel = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            onPress={() => onChange(o.value)}
            style={{ flex: 1, paddingVertical: 8, borderRadius: radius.sm, alignItems: 'center', backgroundColor: sel ? c.bg : 'transparent' }}>
            <Text v="smallStrong" color={sel ? c.text : c.textMuted}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Field(props: TextInputProps & { label?: string; multiline?: boolean }) {
  const { c } = useTheme();
  const { label, style, ...rest } = props;
  return (
    <View style={{ gap: 6 }}>
      {label ? <Text v="smallStrong">{label}</Text> : null}
      <TextInput
        placeholderTextColor={c.textFaint}
        {...rest}
        style={[
          type.body,
          {
            color: c.text,
            backgroundColor: c.surface,
            borderWidth: 1,
            borderColor: c.border,
            borderRadius: radius.md,
            paddingHorizontal: space.md,
            paddingVertical: space.md,
            textAlignVertical: props.multiline ? 'top' : 'center',
          },
          style,
        ]}
      />
    </View>
  );
}

export function EmptyState({ icon, title, text, children }: { icon: IconName; title: string; text?: string; children?: ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingVertical: space.xxxl, paddingHorizontal: space.xl, gap: space.sm }}>
      <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={30} color={c.textMuted} />
      </View>
      <Text v="h3" center>
        {title}
      </Text>
      {text ? (
        <Text v="small" muted center>
          {text}
        </Text>
      ) : null}
      {children}
    </View>
  );
}

export function Loading() {
  const { c } = useTheme();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: c.bg }}>
      <ActivityIndicator color={c.primary} />
    </View>
  );
}

export function Stat({ value, label, color }: { value: string; label: string; color?: string }) {
  return (
    <View style={{ flex: 1, gap: 2 }}>
      <Text v="h2" color={color}>
        {value}
      </Text>
      <Text v="caption" muted>
        {label}
      </Text>
    </View>
  );
}

export function PressableScale(props: PressableProps & { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { style, children, ...rest } = props;
  return (
    <Pressable {...rest} style={({ pressed }) => [{ opacity: pressed ? 0.8 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] }, style]}>
      {children}
    </Pressable>
  );
}
