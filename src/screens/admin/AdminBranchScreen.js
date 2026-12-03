import { useCallback, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import PersonImage from '../../components/PersonImage';
import { IconRow, ProgressBar, TrendStatGrid, percentChange } from '../../components/admin/AdminCards';
import Text from '../../components/AppText';
import BranchForm from '../../components/admin/BranchForm';
import { AdminScreen, Field, ListCard, Row, SectionTitle, Sheet } from '../../components/admin/AdminUI';
import { StateNotice, cardStyle } from '../../components/doctor/DoctorUI';
import { PrimaryButton } from '../../components/ui';
import { useDoctorQuery as useLiveQuery } from '../../hooks/useDoctorQuery';
import { fetchAdminBranch, setAdminQuota, updateAdminBranch } from '../../lib/adminApi';
import { colors } from '../../theme';
import { fs, scale as s } from '../../utils/responsive';

const REGIONS = ['UAE', 'KSA', 'Oman', 'Pakistan', 'USA'];

const avatar = { width: s(40), height: s(40), borderRadius: s(20), marginRight: s(10) };

export default function AdminBranchScreen() {
  const navigation = useNavigation();
  const branchId = useRoute().params?.branchId;
  const loader = useCallback(() => fetchAdminBranch(branchId), [branchId]);
  const { data: branch, error, loading, reload } = useLiveQuery(loader);
  const [editing, setEditing] = useState(false);
  const [quota, setQuota] = useState(null); // { treatmentId, name, target }
  const [quotaError, setQuotaError] = useState('');

  const inactive = branch?.status === 'inactive';

  function toggleStatus() {
    const next = inactive ? 'active' : 'inactive';
    Alert.alert(
      inactive ? 'Reactivate branch' : 'Deactivate branch',
      inactive ? 'Patients will be able to choose it again.' : 'Patients will no longer see this branch or its doctors.',
      [
        { text: 'Keep as is', style: 'cancel' },
        {
          text: inactive ? 'Reactivate' : 'Deactivate',
          style: inactive ? 'default' : 'destructive',
          onPress: async () => {
            try {
              await updateAdminBranch(branch.id, { status: next });
              await reload();
            } catch (statusError) {
              Alert.alert('Not changed', statusError.message);
            }
          },
        },
      ]
    );
  }

  async function saveQuota() {
    setQuotaError('');
    try {
      await setAdminQuota(branch.id, quota.treatmentId, Number(quota.target || 0));
      setQuota(null);
      await reload();
    } catch (saveError) {
      setQuotaError(saveError.message);
    }
  }

  const targets = new Map((branch?.quotas || []).map((q) => [q.treatmentId, q]));

  return (
    <AdminScreen title="Branches" subtitle={branch ? `${branch.name} · ${branch.city}, ${branch.region}` : ''}>
      <StateNotice loading={loading && !branch} error={error} onRetry={reload} />
      {branch ? (
        <>
          <TrendStatGrid
            items={[
              {
                label: "Today's Appointments",
                value: branch.counts.today,
                change: percentChange(branch.counts.today, branch.counts.yesterday),
              },
              { label: 'Awaiting Confirmation', value: branch.counts.pending },
              { label: 'Confirmed Upcoming', value: branch.counts.upcoming },
              {
                label: 'Bookings This Month',
                value: branch.counts.month,
                change: percentChange(branch.counts.month, branch.counts.lastMonth),
              },
            ]}
          />

          <SectionTitle title="Bookings & Capacity" />
          <View style={[cardStyle, { marginTop: s(10) }]}>
            <View style={{ flexDirection: 'row' }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: fs(10), color: colors.desc }}>Bookings Today</Text>
                <Text style={{ fontSize: fs(22), fontWeight: '700', color: colors.ink, marginTop: 4 }}>
                  {branch.counts.today}
                </Text>
              </View>
              <View style={{ flex: 1, alignItems: 'flex-end' }}>
                <Text style={{ fontSize: fs(10), color: colors.desc }}>Monthly Target Reached</Text>
                <Text style={{ fontSize: fs(22), fontWeight: '700', color: colors.ink, marginTop: 4 }}>
                  {branch.quotaPercent !== null ? `${branch.quotaPercent}%` : '—'}
                </Text>
              </View>
            </View>
            <View style={{ marginTop: s(14) }}>
              <ProgressBar percent={branch.quotaPercent} height={8} />
            </View>
            {branch.quotaPercent === null ? (
              <Text style={{ fontSize: fs(10), color: colors.desc, marginTop: s(10) }}>
                Set monthly targets below to track this branch.
              </Text>
            ) : null}
          </View>

          <SectionTitle title="Threshold Status" />
          {branch.attention.length ? (
            branch.attention.map((item) => (
              <IconRow
                key={item.id}
                icon="alert-circle-outline"
                title={item.title}
                body={item.body}
                badge="Action Needed"
                badgeColor="#E39B4B"
                badgeBg="#FBEFE3"
              />
            ))
          ) : (
            <IconRow
              icon="trending-up-outline"
              title="Branch Status"
              body="No bookings or staffing issues need attention."
              badge="Normal"
              badgeColor={colors.success}
              badgeBg={colors.successBg}
            />
          )}

          <SectionTitle title="Details" action="Edit" onAction={() => setEditing(true)} />
          <View style={[cardStyle, { marginTop: s(10) }]}>
            <Row label="Status" value={inactive ? 'Inactive' : 'Active'} />
            <Row label="Address" value={branch.address} />
            <Row label="Phone" value={branch.phone} />
            <Row label="Email" value={branch.email} />
          </View>

          <SectionTitle title="Managers" />
          {branch.managers.length ? (
            branch.managers.map((m) => (
              <ListCard
                key={m.uid}
                leading={<PersonImage style={avatar} />}
                title={m.name}
                line={m.email}
                tag={m.disabled ? 'Disabled' : ''}
                tagColor={colors.danger}
              />
            ))
          ) : (
            <StateNotice empty="No manager assigned. Invite one from Clinic Managers." />
          )}

          <SectionTitle title="Doctors" />
          {branch.doctors.length ? (
            branch.doctors.map((d) => (
              <ListCard
                key={d.id}
                leading={<PersonImage uri={d.photo} style={avatar} />}
                title={d.name}
                line={d.specialty}
                tag={d.hasLogin ? '' : 'No login yet'}
              />
            ))
          ) : (
            <StateNotice empty="No doctors yet. The clinic manager adds them." />
          )}

          <SectionTitle title="Monthly Targets (sessions)" />
          <Text style={{ marginTop: 4, fontSize: fs(11), color: colors.desc }}>Tap a treatment to set its target.</Text>
          <View style={[cardStyle, { marginTop: s(10) }]}>
            {branch.treatments.map((t) => {
              const current = targets.get(t.id);
              return (
                <Pressable
                  key={t.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Set target for ${t.name}`}
                  onPress={() => {
                    setQuotaError('');
                    setQuota({ treatmentId: t.id, name: t.name, target: current ? String(current.target) : '' });
                  }}
                  style={{ flexDirection: 'row', paddingVertical: s(8) }}
                >
                  <Text style={{ flex: 1, fontSize: fs(12), color: colors.ink }}>{t.name}</Text>
                  <Text style={{ fontSize: fs(12), fontWeight: '700', color: current ? colors.brand : colors.muted }}>
                    {current ? `${current.sessions} of ${current.target}` : 'Not set'}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <PrimaryButton
            label="Back To Branches"
            onPress={() => navigation.goBack()}
            style={{ marginTop: s(20), width: '100%' }}
          />
          <PrimaryButton
            label={inactive ? 'Reactivate Branch' : 'Deactivate Branch'}
            onPress={toggleStatus}
            style={{ marginTop: s(10), width: '100%' }}
          />
        </>
      ) : null}

      <BranchForm
        visible={editing}
        branch={branch}
        regions={REGIONS}
        onClose={() => setEditing(false)}
        onSubmit={async (values) => {
          await updateAdminBranch(branch.id, values);
          setEditing(false);
          await reload();
        }}
      />
      <Sheet visible={Boolean(quota)} title={quota?.name || ''} error={quotaError} onClose={() => setQuota(null)}>
        <Field
          label="Sessions per month (0 removes the target)"
          value={quota?.target || ''}
          keyboardType="number-pad"
          onChangeText={(value) => setQuota((prev) => ({ ...prev, target: value.replace(/\D/g, '') }))}
        />
        <PrimaryButton label="Save Target" onPress={saveQuota} style={{ marginTop: s(16), width: '100%' }} />
      </Sheet>
    </AdminScreen>
  );
}
