import { useCallback, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Text from '../../components/AppText';
import { AdminScreen, Choice, Field, Row, Sheet } from '../../components/admin/AdminUI';
import { StateNotice } from '../../components/doctor/DoctorUI';
import { PrimaryButton, SearchField, StatusBadge } from '../../components/ui';
import PersonImage from '../../components/PersonImage';
import { EmptyState, MiniStatRow } from '../../components/admin/AdminCards';
import { useDoctorQuery as useLiveQuery } from '../../hooks/useDoctorQuery';
import {
  fetchAdminBranches,
  fetchAdminManagers,
  inviteAdminManager,
  sendManagerPasswordLink,
  updateAdminManager,
} from '../../lib/adminApi';
import { colors } from '../../theme';
import { fs, scale as s } from '../../utils/responsive';

async function load() {
  const [managers, branches] = await Promise.all([fetchAdminManagers(), fetchAdminBranches()]);
  return { managers, branches: branches.items.filter((b) => b.status !== 'inactive') };
}

const pad2 = (n) => String(n).padStart(2, '0');
const stateOf = (m) => (m.disabled ? 'inactive' : m.lastSignIn ? 'active' : 'invited');

function ManagerCard({ item, branch, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={item.name}
      onPress={onPress}
      style={{ backgroundColor: colors.card, borderRadius: 14, padding: s(14), marginTop: s(12) }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <PersonImage style={{ width: s(44), height: s(44), borderRadius: s(22), marginRight: s(12) }} />
        <View style={{ flex: 1, marginRight: s(8) }}>
          <Text style={{ fontSize: fs(13), fontWeight: '700', color: colors.ink }} numberOfLines={1}>
            {item.name}
          </Text>
          <Text style={{ fontSize: fs(9), color: colors.desc, marginTop: 2 }} numberOfLines={1}>
            {item.email}
          </Text>
          <Text style={{ fontSize: fs(9), color: colors.desc, marginTop: 2 }} numberOfLines={1}>
            {item.branchName}
          </Text>
        </View>
        <StatusBadge status={stateOf(item)} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: s(12) }}>
        <Ionicons name="location-outline" size={s(11)} color={colors.desc} />
        <Text style={{ flex: 1, fontSize: fs(9), color: colors.desc, marginLeft: 4 }} numberOfLines={1}>
          {branch ? `${branch.city}, ${branch.region}` : '—'}
        </Text>
        <Text style={{ fontSize: fs(9), color: colors.brand, fontWeight: '600' }}>{branch?.counts.today ?? 0} today</Text>
      </View>
    </Pressable>
  );
}

export default function AdminManagersScreen() {
  const loader = useCallback(load, []);
  const { data, error, loading, reload } = useLiveQuery(loader);
  const [invite, setInvite] = useState(null); // { name, email, branchId }
  const [selected, setSelected] = useState(null);
  const [saving, setSaving] = useState(false);
  const [sheetError, setSheetError] = useState('');
  const [query, setQuery] = useState('');
  const all = data?.managers || [];
  const q = query.trim().toLowerCase();
  const visible = all.filter((m) => !q || `${m.name} ${m.email} ${m.branchName}`.toLowerCase().includes(q));
  const count = (state) => pad2(all.filter((m) => stateOf(m) === state).length);

  const options = (data?.branches || []).map((b) => ({ key: b.id, label: b.name }));

  async function run(task, success) {
    setSaving(true);
    setSheetError('');
    try {
      const result = await task();
      setInvite(null);
      setSelected(null);
      await reload();
      if (success) Alert.alert('Done', success(result));
    } catch (taskError) {
      setSheetError(taskError.message);
    } finally {
      setSaving(false);
    }
  }

  const emailNote = (result) =>
    result.emailed
      ? 'A link to set the password was emailed.'
      : 'The account was saved, but the email could not be sent. Try "Email password link" again later.';

  return (
    <AdminScreen title="Clinic Managers" subtitle="Each manages one branch">
      <View style={{ marginTop: s(18) }}>
        <SearchField value={query} onChangeText={setQuery} placeholder="Search manager or branch" />
      </View>
      {data ? (
        <MiniStatRow
          icon="people-outline"
          items={[
            { label: 'Total', value: pad2(all.length), sub: 'All accounts' },
            { label: 'Active', value: count('active'), sub: 'Have signed in' },
            { label: 'Invited', value: count('invited'), sub: 'Not signed in yet' },
          ]}
        />
      ) : null}
      <PrimaryButton
        label="Invite Manager"
        size="sm"
        onPress={() => {
          setSheetError('');
          setInvite({ name: '', email: '', branchId: '' });
        }}
        style={{ marginTop: s(14), width: '100%' }}
      />
      <StateNotice
        loading={loading && !data}
        error={error}
        onRetry={reload}
      />
      <Text style={{ fontSize: fs(16), fontWeight: '700', color: colors.ink, marginTop: s(22) }}>Manager Directory</Text>
      {data && !visible.length ? (
        <EmptyState icon="people-outline" text={all.length ? 'No managers found.' : 'No managers yet.'} />
      ) : null}
      {visible.map((m) => (
        <ManagerCard
          key={m.uid}
          item={m}
          branch={data.branches.find((b) => b.id === m.branchId)}
          onPress={() => {
            setSheetError('');
            setSelected({ ...m, newBranchId: m.branchId });
          }}
        />
      ))}

      <Sheet visible={Boolean(invite)} title="Invite Manager" error={sheetError} onClose={() => setInvite(null)}>
        <Field label="Full name" value={invite?.name || ''} onChangeText={(name) => setInvite((v) => ({ ...v, name }))} />
        <Field
          label="Work email"
          value={invite?.email || ''}
          keyboardType="email-address"
          autoCapitalize="none"
          onChangeText={(email) => setInvite((v) => ({ ...v, email }))}
        />
        <Choice
          label="Branch"
          options={options}
          value={invite?.branchId}
          onChange={(branchId) => setInvite((v) => ({ ...v, branchId }))}
        />
        <PrimaryButton
          label="Send Invitation"
          loading={saving}
          disabled={!invite?.name?.trim() || !invite?.email?.trim() || !invite?.branchId}
          onPress={() => run(() => inviteAdminManager(invite), emailNote)}
          style={{ marginTop: s(16), width: '100%' }}
        />
      </Sheet>

      <Sheet visible={Boolean(selected)} title={selected?.name || ''} error={sheetError} onClose={() => setSelected(null)}>
        <Row label="Email" value={selected?.email} />
        <Row label="Status" value={selected?.disabled ? 'Disabled' : 'Active'} />
        <Choice
          label="Branch"
          options={options}
          value={selected?.newBranchId}
          onChange={(newBranchId) => setSelected((v) => ({ ...v, newBranchId }))}
        />
        <PrimaryButton
          label="Move to Branch"
          loading={saving}
          disabled={!selected || selected.newBranchId === selected.branchId}
          onPress={() => run(() => updateAdminManager(selected.uid, { branchId: selected.newBranchId }))}
          style={{ marginTop: s(16), width: '100%' }}
        />
        {[
          ['Email password link', () => run(() => sendManagerPasswordLink(selected.uid), emailNote), colors.brand],
          [
            selected?.disabled ? 'Enable account' : 'Disable account',
            () => run(() => updateAdminManager(selected.uid, { disabled: !selected.disabled })),
            colors.danger,
          ],
        ].map(([label, onPress, color]) => (
          <Pressable key={label} accessibilityRole="button" onPress={onPress} style={{ marginTop: s(14), alignItems: 'center' }}>
            <Text style={{ fontSize: fs(12), fontWeight: '700', color }}>{label}</Text>
          </Pressable>
        ))}
      </Sheet>
    </AdminScreen>
  );
}
