import { useState } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Text from '../AppText';
import IconCircleButton from '../ui/IconCircleButton';
import { ADMIN_REGIONS } from '../RegionSwitcher';
import { colors } from '../../theme';
import { fs, scale as s } from '../../utils/responsive';
import { setAdminRegion, useAdminRegion } from './adminRegion';

const OPTIONS = [{ id: 'all', short: '', label: 'All regions', name: 'Every clinic', flag: '🌍' }].concat(
  ADMIN_REGIONS.map((item) => ({ ...item, label: item.short }))
);

// A modal, because Android ignores taps on a dropdown that overflows its header row.
function RegionMenu({ open, onClose }) {
  const region = useAdminRegion();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable accessibilityLabel="Close region list" onPress={onClose} style={{ flex: 1, alignItems: 'center' }}>
        <View style={{ width: '100%', maxWidth: 480, alignItems: 'flex-end', paddingTop: insets.top + s(64), paddingHorizontal: s(20) }}>
          <View
            style={{
              width: s(220),
              backgroundColor: colors.card,
              borderRadius: 14,
              overflow: 'hidden',
              shadowColor: '#1A1410',
              shadowOpacity: 0.12,
              shadowRadius: 16,
              shadowOffset: { width: 0, height: 8 },
              elevation: 10,
            }}
          >
            {OPTIONS.map((item, index) => {
              const selected = item.short === region;
              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => {
                    setAdminRegion(item.short);
                    onClose();
                  }}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingHorizontal: s(12),
                    paddingVertical: s(11),
                    backgroundColor: selected ? colors.brandSoft : colors.card,
                    borderTopWidth: index === 0 ? 0 : 1,
                    borderTopColor: 'rgba(26,20,16,0.06)',
                  }}
                >
                  <Text style={{ fontSize: fs(15), marginRight: s(10) }}>{item.flag}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: fs(12), fontWeight: '600', color: colors.ink }}>{item.label}</Text>
                    <Text style={{ fontSize: fs(9), color: colors.mutedBrand, marginTop: 2 }}>{item.name}</Text>
                  </View>
                  {selected ? <Ionicons name="checkmark-circle" size={s(16)} color={colors.brand} /> : null}
                </Pressable>
              );
            })}
          </View>
        </View>
      </Pressable>
    </Modal>
  );
}

export function AdminRegionGlobe() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <IconCircleButton
        name="globe-outline"
        color={colors.brand}
        size={36}
        iconSize={s(17)}
        accessibilityLabel="Switch region"
        onPress={() => setOpen(true)}
      />
      <RegionMenu open={open} onClose={() => setOpen(false)} />
    </>
  );
}

/** The flag and region name under the greeting on Home. */
export function AdminRegionLabel() {
  const [open, setOpen] = useState(false);
  const region = useAdminRegion();
  const active = OPTIONS.find((item) => item.short === region) || OPTIONS[0];
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Change region"
        onPress={() => setOpen(true)}
        hitSlop={6}
        style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start' }}
      >
        <Ionicons name="location-sharp" size={s(11)} color={colors.brand} />
        <Text style={{ fontSize: fs(11), color: colors.mutedBrand, marginLeft: 2, fontWeight: '600' }}>
          {`${active.flag} ${active.label}`}
        </Text>
        <Ionicons name="chevron-down" size={s(11)} color={colors.mutedBrand} style={{ marginLeft: 2 }} />
      </Pressable>
      <RegionMenu open={open} onClose={() => setOpen(false)} />
    </>
  );
}
