import { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import Text from '../components/AppText';
import { FilterChips, PersonCard, StateNotice } from '../components/doctor/DoctorUI';
import { NotificationBellButton, SearchField } from '../components/ui';
import { useDoctorQuery as useLiveQuery } from '../hooks/useDoctorQuery';
import { fetchManagerAppointments } from '../lib/clinic';
import { colors, spacing } from '../theme';
import { fs, scale as s, useTopPadding } from '../utils/responsive';

const FILTERS = [
  { key: 'pending', label: 'Pending' },
  { key: 'upcoming', label: 'Confirmed' },
  { key: 'completed', label: 'Completed' },
  { key: 'canceled', label: 'Canceled' },
];

/** Every booking at this manager's clinic, whoever made the last change. */
export default function ManagerAppointmentsScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const topPad = useTopPadding(24);
  const [filter, setFilter] = useState('pending');
  const [query, setQuery] = useState('');
  const { data, error, loading, reload } = useLiveQuery(fetchManagerAppointments);

  const items = data?.items || [];
  const q = query.trim().toLowerCase();
  const visible = items.filter(
    (item) =>
      item.status === filter &&
      (!q || `${item.patient} ${item.doctor} ${item.treatment} ${item.requestId}`.toLowerCase().includes(q))
  );
  if (filter === 'completed' || filter === 'canceled') visible.reverse();

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar style="dark" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingTop: topPad,
          paddingHorizontal: spacing.screen,
          paddingBottom: insets.bottom + spacing.tabBarClearance,
          alignItems: 'center',
        }}
      >
        <View style={{ width: '100%', maxWidth: spacing.maxContent }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={{ flex: 1, fontSize: fs(18), fontWeight: '700', color: colors.ink }}>Appointments</Text>
            <NotificationBellButton color={colors.brand} />
          </View>
          <View style={{ marginTop: s(16) }}>
            <SearchField value={query} onChangeText={setQuery} placeholder="Search patient, doctor or request ID" />
          </View>
          <FilterChips
            options={FILTERS.map((option) => ({
              ...option,
              label: `${option.label} (${items.filter((item) => item.status === option.key).length})`,
            }))}
            value={filter}
            onChange={setFilter}
          />

          <StateNotice
            loading={loading && !data}
            error={error}
            onRetry={reload}
            empty={data && !visible.length ? 'No appointments in this list.' : ''}
          />

          {visible.map((item) => (
            <PersonCard
              key={item.id}
              name={item.patient}
              line={`${item.treatment} · ${item.doctor}`}
              subline={`${item.dateLabel} · ${item.time}${item.rescheduledBy || item.rescheduleReason ? ' · Rescheduled' : ''}`}
              status={item.status}
              onPress={() => navigation.navigate('AppointmentRequestDetail', { requestId: item.id })}
            />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
