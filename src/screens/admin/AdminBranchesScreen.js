import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import Text from '../../components/AppText';
import BranchForm from '../../components/admin/BranchForm';
import { AdminScreen } from '../../components/admin/AdminUI';
import { EmptyState, MiniStatRow, ProgressBar, TrendPill, percentChange } from '../../components/admin/AdminCards';
import { AdminRegionGlobe } from '../../components/admin/AdminRegionPicker';
import { useAdminRegion } from '../../components/admin/adminRegion';
import { StateNotice } from '../../components/doctor/DoctorUI';
import { PrimaryButton, SearchField, StatusBadge } from '../../components/ui';
import { useDoctorQuery as useLiveQuery } from '../../hooks/useDoctorQuery';
import { createAdminBranch, fetchAdminBranches } from '../../lib/adminApi';
import { colors } from '../../theme';
import { fs, scale as s } from '../../utils/responsive';

const pad2 = (n) => String(n).padStart(2, '0');

function BranchCard({ item, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={item.name}
      onPress={onPress}
      style={{ backgroundColor: colors.card, borderRadius: 14, padding: s(8), marginBottom: s(12), flexDirection: 'row' }}
    >
      <Image
        source={require('../../../assets/brachtabimage.png')}
        contentFit="cover"
        style={{ width: s(78), height: s(84), borderRadius: 10, backgroundColor: colors.fieldAlt }}
      />
      <View style={{ flex: 1, marginLeft: s(10), paddingVertical: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
          <Text style={{ flex: 1, fontSize: fs(12), fontWeight: '700', color: colors.ink, marginRight: 6 }} numberOfLines={1}>
            {item.name}
          </Text>
          {item.status === 'inactive' ? (
            <StatusBadge status="inactive" />
          ) : (
            <TrendPill change={percentChange(item.counts.month, item.counts.lastMonth)} />
          )}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 3 }}>
          <Ionicons name="location-outline" size={s(10)} color={colors.desc} />
          <Text style={{ fontSize: fs(9), color: colors.desc, marginLeft: 3 }} numberOfLines={1}>
            {item.city}, {item.region}{item.timeZone ? ` · ${item.timeZone}` : ''}
          </Text>
        </View>
        <Text style={{ fontSize: fs(9), color: colors.mutedBrand, marginTop: 3 }} numberOfLines={1}>
          {item.doctorCount} doctor(s) · {item.managerCount} manager(s)
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginTop: s(6) }}>
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap' }}>
            <Text style={{ fontSize: fs(13), fontWeight: '700', color: colors.brand }}>{item.counts.month}</Text>
            <Text style={{ fontSize: fs(8, 8), color: colors.desc, marginLeft: 5 }}>( This Month Bookings )</Text>
          </View>
          <View style={{ width: s(70), alignItems: 'flex-end' }}>
            <Text style={{ fontSize: fs(8, 8), color: colors.desc, marginBottom: 3 }}>
              {item.quotaPercent !== null ? `${item.quotaPercent}%` : 'No target'}
            </Text>
            <View style={{ width: '100%' }}>
              <ProgressBar percent={item.quotaPercent} height={4} />
            </View>
          </View>
        </View>
      </View>
    </Pressable>
  );
}

export default function AdminBranchesScreen() {
  const navigation = useNavigation();
  const region = useAdminRegion();
  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(false);
  const loader = useCallback(() => fetchAdminBranches(region), [region]);
  const { data, error, loading, reload } = useLiveQuery(loader);

  const items = data?.items || [];
  const q = query.trim().toLowerCase();
  const visible = items.filter((b) => !q || `${b.name} ${b.city} ${b.region}`.toLowerCase().includes(q));
  const active = items.filter((b) => b.status !== 'inactive').length;
  const attention = items.filter((b) => b.needsAttention).length;
  const share = (n) => `${items.length ? Math.round((n / items.length) * 100) : 0}% Of Total`;

  return (
    <AdminScreen title="Branches" tab onBack={() => navigation.navigate('Home')} right={<AdminRegionGlobe />}>
      <View style={{ marginTop: s(18) }}>
        <SearchField value={query} onChangeText={setQuery} placeholder="Search branch or city" showButton={false} />
      </View>

      {data ? (
        <MiniStatRow
          icon="business-outline"
          items={[
            { label: 'Total', value: pad2(items.length), sub: region ? `${region} Clinics` : 'All Regions' },
            { label: 'Active', value: pad2(active), sub: share(active) },
            { label: 'Attention', value: pad2(attention), sub: share(attention) },
          ]}
        />
      ) : null}

      <PrimaryButton label="Add Branch" size="sm" onPress={() => setAdding(true)} style={{ marginTop: s(14), width: '100%' }} />

      <Text style={{ fontSize: fs(16), fontWeight: '700', color: colors.ink, marginTop: s(22), marginBottom: s(10) }}>
        Rank Ledger By
      </Text>
      <StateNotice loading={loading && !data} error={error} onRetry={reload} />
      {data && !visible.length ? <EmptyState icon="business-outline" text="No branches found." /> : null}
      {visible.map((b) => (
        <BranchCard key={b.id} item={b} onPress={() => navigation.navigate('AdminBranch', { branchId: b.id })} />
      ))}
      <BranchForm
        visible={adding}
        regions={data?.regions || []}
        onClose={() => setAdding(false)}
        onSubmit={async (values) => {
          await createAdminBranch(values);
          setAdding(false);
          await reload();
        }}
      />
    </AdminScreen>
  );
}
