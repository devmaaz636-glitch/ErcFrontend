import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Text from '../AppText';
import { IconCircleButton, NotificationBellButton } from '../ui';
import { cardStyle } from '../doctor/DoctorUI';
import { colors, spacing } from '../../theme';
import { fs, scale as s, useTopPadding } from '../../utils/responsive';

export function AdminScreen({ title, subtitle, back = true, onBack, tab = false, right, header, children }) {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const topPad = useTopPadding(20);
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar style="dark" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingTop: topPad,
          paddingHorizontal: spacing.screen,
          paddingBottom: insets.bottom + (tab ? spacing.tabBarClearance : s(28)),
          alignItems: 'center',
        }}
      >
        <View style={{ width: '100%', maxWidth: spacing.maxContent }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            {header || (
              <>
                {back ? (
                  <IconCircleButton
                    name="chevron-back"
                    accessibilityLabel="Go back"
                    onPress={onBack || (() => navigation.goBack())}
                  />
                ) : null}
                <View style={{ flex: 1, marginLeft: back ? s(12) : 0, marginRight: s(8) }}>
                  <Text style={{ fontSize: fs(16), fontWeight: '700', color: colors.ink }} numberOfLines={2}>
                    {title}
                  </Text>
                  {subtitle ? (
                    <Text style={{ marginTop: 2, fontSize: fs(10), color: colors.desc }} numberOfLines={2}>
                      {subtitle}
                    </Text>
                  ) : null}
                </View>
              </>
            )}
            {right ? <View style={{ marginRight: s(8) }}>{right}</View> : null}
            <NotificationBellButton color={colors.brand} />
          </View>
          {children}
        </View>
      </ScrollView>
    </View>
  );
}

export function SectionTitle({ title, action, onAction }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: s(20) }}>
      <Text style={{ flex: 1, fontSize: fs(14), fontWeight: '700', color: colors.ink }}>{title}</Text>
      {action ? (
        <Pressable accessibilityRole="button" onPress={onAction} hitSlop={10}>
          <Text style={{ fontSize: fs(12), fontWeight: '700', color: colors.brand }}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Row({ label, value }) {
  return (
    <View style={{ flexDirection: 'row', paddingVertical: s(6) }}>
      <Text style={{ width: '36%', fontSize: fs(11), color: colors.desc }}>{label}</Text>
      <Text style={{ flex: 1, fontSize: fs(12), fontWeight: '600', color: colors.ink }}>{value || '—'}</Text>
    </View>
  );
}

/** A tappable card with a title, one or two lines and an optional right-hand label. */
export function ListCard({ leading, title, line, subline, tag, tagColor = colors.brand, onPress, children }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={onPress} style={[cardStyle, { marginTop: s(10) }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        {leading}
        <View style={{ flex: 1, marginRight: s(8) }}>
          <Text style={{ fontSize: fs(13), fontWeight: '700', color: colors.ink }} numberOfLines={2}>
            {title}
          </Text>
          {line ? <Text style={{ marginTop: 3, fontSize: fs(11), color: colors.desc }}>{line}</Text> : null}
          {subline ? <Text style={{ marginTop: 2, fontSize: fs(10), color: colors.muted }}>{subline}</Text> : null}
        </View>
        {tag ? <Text style={{ fontSize: fs(11), fontWeight: '700', color: tagColor }}>{tag}</Text> : null}
        {onPress ? <Ionicons name="chevron-forward" size={s(14)} color={colors.muted} style={{ marginLeft: s(6) }} /> : null}
      </View>
      {children}
    </Pressable>
  );
}

export function Choice({ label, options, value, onChange }) {
  return (
    <View style={{ marginTop: s(12) }}>
      <Text style={{ fontSize: fs(11), color: colors.desc }}>{label}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: s(8), marginTop: s(8) }}>
        {options.map((option) => {
          const key = option.key ?? option;
          const active = key === value;
          return (
            <Pressable
              key={key}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => onChange(key)}
              style={{
                paddingHorizontal: s(12),
                paddingVertical: s(7),
                borderRadius: 999,
                backgroundColor: active ? colors.brand : '#F6E6D6',
              }}
            >
              <Text style={{ fontSize: fs(11), color: active ? colors.white : colors.ink }}>{option.label ?? option}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function Field({ label, multiline, ...props }) {
  return (
    <View style={{ marginTop: s(12) }}>
      <Text style={{ fontSize: fs(11), color: colors.desc }}>{label}</Text>
      <TextInput
        placeholder={label}
        placeholderTextColor={colors.muted}
        multiline={multiline}
        {...props}
        style={{
          marginTop: s(6),
          borderWidth: 1,
          borderColor: '#EFE5DB',
          borderRadius: 12,
          paddingHorizontal: s(12),
          paddingVertical: s(10),
          minHeight: multiline ? s(70) : undefined,
          textAlignVertical: multiline ? 'top' : 'center',
          color: colors.ink,
          fontSize: fs(13),
        }}
      />
    </View>
  );
}

export function Sheet({ visible, title, error, onClose, children }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: s(18) }}
      >
        <View style={[cardStyle, { maxHeight: '92%', width: '100%', maxWidth: 420, alignSelf: 'center' }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={{ flex: 1, fontSize: fs(15), fontWeight: '700', color: colors.ink }}>{title}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} hitSlop={10}>
              <Ionicons name="close" size={s(20)} color={colors.ink} />
            </Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled">
            {children}
            {error ? <Text style={{ marginTop: s(10), fontSize: fs(11), color: colors.danger }}>{error}</Text> : null}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
