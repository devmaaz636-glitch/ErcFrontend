import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Text from '../../components/AppText';
import UserAvatar from '../../components/UserAvatar';
import { AdminScreen } from '../../components/admin/AdminUI';
import { GradientFill, GradientStatGrid, ProgressBar } from '../../components/admin/AdminCards';
import { AdminRegionGlobe, AdminRegionLabel } from '../../components/admin/AdminRegionPicker';
import { useAdminRegion } from '../../components/admin/adminRegion';
import { StateNotice } from '../../components/doctor/DoctorUI';
import { SearchField, SectionHeader } from '../../components/ui';
import { useSession } from '../../context/SessionContext';
import { useDoctorQuery as useLiveQuery } from '../../hooks/useDoctorQuery';
import { fetchAdminDashboard } from '../../lib/adminApi';
import { colors } from '../../theme';
import { fs, scale as s } from '../../utils/responsive';

const SHORTCUTS = [
  { label: 'Clinic Managers', icon: 'people-outline', route: 'AdminManagers' },
  { label: 'Doctor Logins', icon: 'medkit-outline', route: 'AdminDoctors' },
  { label: 'Treatment Catalog', icon: 'pricetags-outline', route: 'AdminTreatments' },
];

function Shortcut({ item, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={item.label}
      onPress={onPress}
      style={{ flex: 1, backgroundColor: colors.card, borderRadius: 16, paddingVertical: s(12), paddingHorizontal: s(6), alignItems: 'center' }}
    >
      <View
        style={{ width: s(36), height: s(36), borderRadius: s(18), backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' }}
      >
        <Ionicons name={item.icon} size={s(17)} color={colors.brand} />
      </View>
      <Text style={{ fontSize: fs(10), fontWeight: '600', color: colors.ink, marginTop: s(8), textAlign: 'center' }}>
        {item.label}
      </Text>
    </Pressable>
  );
}

function AttentionCard({ item, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={item.title}
      onPress={onPress}
      style={{ backgroundColor: colors.card, borderRadius: 14, padding: s(12), marginBottom: s(10), flexDirection: 'row' }}
    >
      <View
        style={{ width: s(32), height: s(32), borderRadius: 8, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center', marginRight: s(10) }}
      >
        <Ionicons name="alert-circle-outline" size={s(18)} color={colors.white} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: fs(12), fontWeight: '700', color: colors.ink }}>{item.title}</Text>
        <Text style={{ fontSize: fs(9), color: colors.desc, marginTop: 4 }}>{item.body}</Text>
      </View>
    </Pressable>
  );
}

function BranchRow({ item, rank, onPress }) {
  const size = s(24);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={item.name}
      onPress={onPress}
      style={{ backgroundColor: colors.card, borderRadius: 16, paddingVertical: s(12), paddingHorizontal: s(14), marginBottom: s(14) }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View
          style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', marginRight: s(12), backgroundColor: colors.brand }}
        >
          <GradientFill />
          <Text style={{ fontSize: fs(11), fontWeight: '700', color: colors.white }}>{rank}</Text>
        </View>
        <View style={{ flex: 1, marginRight: s(8) }}>
          <Text style={{ fontSize: fs(13), fontWeight: '700', color: colors.ink }} numberOfLines={1}>
            {item.name}
          </Text>
          <Text style={{ fontSize: fs(10), color: colors.desc, marginTop: 2 }} numberOfLines={1}>
            {item.address || `${item.city}, ${item.region}`}
          </Text>
        </View>
        <View style={{ alignItems: 'center' }}>
          <Text style={{ fontSize: fs(14), fontWeight: '700', color: colors.brand }}>{item.counts.month}</Text>
          <Text style={{ fontSize: fs(7, 7), color: colors.success, marginTop: 2 }}>
            {item.quotaPercent !== null ? `${item.quotaPercent}% of Target` : 'this month'}
          </Text>
        </View>
      </View>
      <View style={{ marginTop: s(10) }}>
        <ProgressBar percent={item.quotaPercent} />
      </View>
    </Pressable>
  );
}

export default function AdminHomeScreen() {
  const navigation = useNavigation();
  const { user } = useSession();
  const region = useAdminRegion();
  const [query, setQuery] = useState('');
  const loader = useCallback(() => fetchAdminDashboard(region), [region]);
  const { data, error, loading, reload } = useLiveQuery(loader);

  const q = query.trim().toLowerCase();
  const matches = (text) => !q || text.toLowerCase().includes(q);
  const attention = (data?.attention || []).filter((item) => matches(`${item.title} ${item.body}`));
  const ranked = (data?.leaderboard || []).map((branch, index) => ({ branch, rank: index + 1 }));
  const leaders = ranked.filter(({ branch }) => matches(`${branch.name} ${branch.city}`)).slice(0, 5);
  const openBranch = (branchId) => navigation.navigate('AdminBranch', { branchId });

  return (
    <AdminScreen
      back={false}
      tab
      header={
        <>
          <UserAvatar uri={user?.photoUrl} size={s(40)} />
          <View style={{ flex: 1, marginLeft: s(10), marginRight: s(8) }}>
            <Text style={{ fontSize: fs(14), fontWeight: '700', color: colors.ink }} numberOfLines={1}>
              Hi, {user?.name || 'there'} 👋
            </Text>
            <View style={{ marginTop: 2 }}>
              <AdminRegionLabel />
            </View>
          </View>
        </>
      }
      right={<AdminRegionGlobe />}
    >
      <View style={{ marginTop: s(18) }}>
        <SearchField value={query} onChangeText={setQuery} placeholder="Search branch or alert" />
      </View>
      <StateNotice loading={loading && !data} error={error} onRetry={reload} />

      {data ? (
        <>
          <GradientStatGrid
            items={[
              { icon: 'calendar-outline', label: "Today's Appointments", value: data.stats.today },
              { icon: 'time-outline', label: 'Awaiting Confirmation', value: data.stats.pending },
              { icon: 'checkmark-circle-outline', label: 'Confirmed Upcoming', value: data.stats.upcoming },
              { icon: 'stats-chart-outline', label: 'Bookings This Month', value: data.stats.month },
            ]}
          />

          <View style={{ flexDirection: 'row', gap: s(10) }}>
            {SHORTCUTS.map((item) => (
              <Shortcut key={item.route} item={item} onPress={() => navigation.navigate(item.route)} />
            ))}
          </View>

          <SectionHeader title="Need Attention" />
          {attention.map((item) => (
            <AttentionCard key={item.id} item={item} onPress={() => openBranch(item.branchId)} />
          ))}
          {attention.length ? null : <StateNotice empty="Nothing needs your attention." />}

          <SectionHeader title="Branch Leaderboard" large onAction={() => navigation.navigate('BranchesTab')} />
          {leaders.map(({ branch, rank }) => (
            <BranchRow key={branch.id} item={branch} rank={rank} onPress={() => openBranch(branch.id)} />
          ))}
          {leaders.length ? null : <StateNotice empty="No branches found." />}
        </>
      ) : null}
    </AdminScreen>
  );
}
