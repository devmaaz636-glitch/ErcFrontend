// The head-office card designs: gradient tiles, trend badges and icon rows.
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Text from '../AppText';
import CalendarStatIcon from '../ui/CalendarStatIcon';
import { colors } from '../../theme';
import { fs, scale as s } from '../../utils/responsive';

export function GradientFill({ horizontal = false }) {
  return (
    <LinearGradient
      pointerEvents="none"
      colors={[colors.brand, colors.brandLight]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: horizontal ? 0 : 1 }}
      style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
    />
  );
}

/** Two-by-two gradient tiles with an icon (Home). */
export function GradientStatGrid({ items }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: s(22) }}>
      {items.map((item) => (
        <View
          key={item.label}
          style={{ width: '48%', minHeight: s(104), borderRadius: 16, overflow: 'hidden', marginBottom: s(12), backgroundColor: colors.brand }}
        >
          <GradientFill />
          <View style={{ flex: 1, padding: s(14), justifyContent: 'space-between' }}>
            <Ionicons name={item.icon} size={s(18)} color={colors.white} />
            <View style={{ marginTop: s(10) }}>
              <Text style={{ fontSize: fs(22), fontWeight: '700', color: colors.white }}>{item.value ?? '—'}</Text>
              <Text style={{ fontSize: fs(11), color: colors.white, marginTop: 2 }} numberOfLines={2}>
                {item.label}
              </Text>
            </View>
          </View>
        </View>
      ))}
    </View>
  );
}

/** Three narrow gradient tiles in a row (Branches, Managers). */
export function MiniStatRow({ icon, items }) {
  return (
    <View style={{ flexDirection: 'row', gap: s(10), marginTop: s(16) }}>
      {items.map((item) => (
        <View
          key={item.label}
          style={{ flex: 1, borderRadius: 14, overflow: 'hidden', minHeight: s(78), backgroundColor: colors.brand }}
        >
          <GradientFill />
          <View style={{ flex: 1, padding: s(10), justifyContent: 'space-between' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{ flex: 1, fontSize: fs(11), fontWeight: '600', color: colors.white }} numberOfLines={1}>
                {item.label}
              </Text>
              <Ionicons name={icon} size={s(12)} color={colors.brandMuted} />
            </View>
            <Text style={{ fontSize: fs(20), fontWeight: '700', color: colors.white, marginTop: s(6) }}>{item.value}</Text>
            <Text style={{ fontSize: fs(8, 8), color: colors.brandMuted, marginTop: s(4) }} numberOfLines={1}>
              {item.sub}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}

/** Percentage change, or null when there is nothing to compare against. */
export const percentChange = (now, before) => (before ? ((now - before) / before) * 100 : null);

export function TrendPill({ change }) {
  if (change === null || change === undefined) return null;
  const up = change >= 0;
  const tone = up ? colors.success : colors.danger;
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: up ? colors.successBg : colors.dangerBg,
        borderRadius: 10,
        paddingHorizontal: s(7),
        height: s(20),
      }}
    >
      <Text style={{ fontSize: fs(8, 8), fontWeight: '600', color: tone, marginRight: 3 }}>
        {Math.abs(change).toFixed(1)}%
      </Text>
      <Ionicons name={up ? 'trending-up' : 'trending-down'} size={s(10)} color={tone} />
    </View>
  );
}

/** White tiles with the round calendar icon and a trend badge. */
export function TrendStatGrid({ items }) {
  const size = s(30);
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: s(16) }}>
      {items.map((item) => (
        <View
          key={item.label}
          style={{ width: '48%', backgroundColor: colors.card, borderRadius: 16, padding: s(12), marginBottom: s(12) }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <LinearGradient
              colors={[colors.brand, '#EFB584']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }}
            >
              <CalendarStatIcon size={s(14)} />
            </LinearGradient>
            <TrendPill change={item.change} />
          </View>
          <Text style={{ fontSize: fs(22), fontWeight: '700', color: colors.ink, marginTop: s(12) }}>{item.value}</Text>
          <Text style={{ fontSize: fs(10), color: colors.desc, marginTop: 2 }} numberOfLines={1}>
            {item.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

/** A white row with a round icon, a title, a line of text and an optional badge. */
export function IconRow({ icon, title, body, badge, badgeColor = colors.brand, badgeBg = colors.warningBg, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      disabled={!onPress}
      onPress={onPress}
      style={{ backgroundColor: colors.card, borderRadius: 14, padding: s(12), marginTop: s(10), flexDirection: 'row', alignItems: 'center' }}
    >
      <View
        style={{
          width: s(34),
          height: s(34),
          borderRadius: s(17),
          backgroundColor: '#FBEFE3',
          alignItems: 'center',
          justifyContent: 'center',
          marginRight: s(10),
        }}
      >
        <Ionicons name={icon} size={s(16)} color={colors.brand} />
      </View>
      <View style={{ flex: 1, marginRight: s(6) }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ flex: 1, fontSize: fs(13), fontWeight: '700', color: colors.ink }} numberOfLines={2}>
            {title}
          </Text>
          {badge ? (
            <View style={{ backgroundColor: badgeBg, borderRadius: 10, paddingHorizontal: s(8), height: s(20), justifyContent: 'center', marginLeft: s(6) }}>
              <Text style={{ fontSize: fs(9), fontWeight: '600', color: badgeColor }}>{badge}</Text>
            </View>
          ) : null}
        </View>
        {body ? <Text style={{ fontSize: fs(10), color: colors.desc, marginTop: 4 }}>{body}</Text> : null}
      </View>
      {onPress ? <Ionicons name="chevron-forward" size={s(16)} color={colors.mutedBrand} /> : null}
    </Pressable>
  );
}

export function ProgressBar({ percent, height = 6 }) {
  return (
    <View style={{ height, borderRadius: height / 2, backgroundColor: colors.barTrack, overflow: 'hidden' }}>
      <View style={{ width: `${percent || 0}%`, height }}>
        <GradientFill horizontal />
      </View>
    </View>
  );
}

export function EmptyState({ icon, text }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: s(30) }}>
      <Ionicons name={icon} size={s(28)} color={colors.muted} />
      <Text style={{ fontSize: fs(11), color: colors.desc, marginTop: 8, textAlign: 'center' }}>{text}</Text>
    </View>
  );
}
