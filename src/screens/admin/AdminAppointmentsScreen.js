import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import Text from '../../components/AppText';
import { AdminScreen } from '../../components/admin/AdminUI';
import { EmptyState, TrendStatGrid, percentChange } from '../../components/admin/AdminCards';
import { AdminRegionGlobe } from '../../components/admin/AdminRegionPicker';
import { useAdminRegion } from '../../components/admin/adminRegion';
import { StateNotice, StatusChip } from '../../components/doctor/DoctorUI';
import { SearchField } from '../../components/ui';
import { useDoctorQuery as useLiveQuery } from '../../hooks/useDoctorQuery';
import { fetchAdminAppointments } from '../../lib/adminApi';
import { colors } from '../../theme';
import { fs, scale as s } from '../../utils/responsive';

const STATUSES = [
  { key: 'pending', label: 'Pending' },
  { key: 'upcoming', label: 'Confirmed' },
  { key: 'completed', label: 'Completed' },
  { key: 'canceled', label: 'Canceled' },
];

const dateKey = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function stats(items) {
  const now = new Date();
  const today = dateKey(now);
  const yesterday = dateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
  const month = today.slice(0, 7);
  const lastMonth = dateKey(new Date(now.getFullYear(), now.getMonth() - 1, 1)).slice(0, 7);
  const booked = items.filter((a) => a.status !== 'canceled');
  const on = (prefix) => booked.filter((a) => a.date.startsWith(prefix)).length;
  return [
    { label: "Today's Appointments", value: on(today), change: percentChange(on(today), on(yesterday)) },
    { label: 'This Month', value: on(month), change: percentChange(on(month), on(lastMonth)) },
    { label: 'Completed Visits', value: items.filter((a) => a.status === 'completed').length },
    { label: 'Canceled Bookings', value: items.length - booked.length },
  ];
}

function Detail({ icon, text }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: s(10), marginBottom: s(4) }}>
      <Ionicons name={icon} size={s(11)} color={colors.brand} />
      <Text style={{ fontSize: fs(9), color: colors.desc, marginLeft: 4 }}>{text}</Text>
    </View>
  );
}

function AppointmentCard({ item, onPress }) {
  const day = new Date(`${item.date}T00:00:00`).toLocaleDateString('en-US', { weekday: 'long' });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={item.patientName}
      onPress={onPress}
      style={{ borderRadius: 16, backgroundColor: colors.card, marginBottom: s(12), padding: s(14) }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
        <View style={{ flex: 1, marginRight: s(8) }}>
          <Text style={{ fontSize: fs(13), fontWeight: '700', color: colors.ink }} numberOfLines={1}>
            {item.patientName}
          </Text>
          <Text style={{ fontSize: fs(9), color: colors.desc, marginTop: 2 }} numberOfLines={1}>
            {item.requestId} · {item.branchName}
          </Text>
        </View>
        <StatusChip status={item.status} />
      </View>
      <Text style={{ fontSize: fs(10), color: colors.ink, marginTop: s(10) }} numberOfLines={1}>
        {item.treatment}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: s(8) }}>
        <Detail icon="calendar-outline" text={day} />
        <Detail icon="today-outline" text={item.dateLabel} />
        <Detail icon="time-outline" text={item.time} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: s(6) }}>
        <Ionicons name="person-outline" size={s(11)} color={colors.desc} />
        <Text style={{ fontSize: fs(9), color: colors.desc, marginLeft: 4 }} numberOfLines={1}>
          {item.doctorName}
        </Text>
      </View>
    </Pressable>
  );
}

function FilterTabs({ options, active, onChange }) {
  return (
    <View style={{ flexDirection: 'row', backgroundColor: colors.card, borderRadius: 24, padding: 4, marginTop: s(14) }}>
      {options.map((tab) => {
        const selected = tab.key === active;
        return (
          <Pressable
            key={tab.key}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onChange(tab.key)}
            style={{
              flex: 1,
              height: s(42),
              borderRadius: 20,
              backgroundColor: selected ? colors.brand : 'transparent',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ fontSize: fs(10), fontWeight: '600', color: selected ? colors.white : colors.desc }} numberOfLines={1}>
              {tab.label}
            </Text>
            <Text style={{ fontSize: fs(9), color: selected ? colors.white : colors.muted }}>{tab.count}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Every booking in every clinic. View only: doctors and managers act on them. */
export default function AdminAppointmentsScreen() {
  const navigation = useNavigation();
  const region = useAdminRegion();
  const [status, setStatus] = useState('pending');
  const [query, setQuery] = useState('');
  const loader = useCallback(() => fetchAdminAppointments(region), [region]);
  const { data, error, loading, reload } = useLiveQuery(loader);

  const items = data?.items || [];
  const q = query.trim().toLowerCase();
  const visible = items.filter(
    (a) =>
      a.status === status &&
      (!q || `${a.patientName} ${a.doctorName} ${a.treatment} ${a.branchName} ${a.requestId}`.toLowerCase().includes(q))
  );
  if (status === 'completed' || status === 'canceled') visible.reverse();

  return (
    <AdminScreen
      title="Appointments"
      subtitle={`${region || 'All regions'} · view only`}
      tab
      onBack={() => navigation.navigate('Home')}
      right={<AdminRegionGlobe />}
    >
      {data ? <TrendStatGrid items={stats(items)} /> : null}

      <Text style={{ fontSize: fs(18), fontWeight: '700', color: colors.ink, marginTop: s(10) }}>Appointment List</Text>
      <View style={{ marginTop: s(12) }}>
        <SearchField value={query} onChangeText={setQuery} placeholder="Search patient, doctor or branch" />
      </View>
      <FilterTabs
        options={STATUSES.map((o) => ({ ...o, count: items.filter((a) => a.status === o.key).length }))}
        active={status}
        onChange={setStatus}
      />

      <View style={{ marginTop: s(16) }}>
        <StateNotice loading={loading && !data} error={error} onRetry={reload} />
        {data && !visible.length ? <EmptyState icon="calendar-outline" text="No appointments in this list." /> : null}
        {visible.map((a) => (
          <AppointmentCard key={a.id} item={a} onPress={() => navigation.navigate('AdminAppointment', { appointmentId: a.id })} />
        ))}
      </View>
    </AdminScreen>
  );
}
