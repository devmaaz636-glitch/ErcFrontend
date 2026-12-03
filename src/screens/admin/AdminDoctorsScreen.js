import { useCallback, useState } from 'react';
import { Alert, Pressable } from 'react-native';
import Text from '../../components/AppText';
import { AdminScreen, Field, ListCard, Row, Sheet } from '../../components/admin/AdminUI';
import { StateNotice } from '../../components/doctor/DoctorUI';
import { PrimaryButton } from '../../components/ui';
import PersonImage from '../../components/PersonImage';
import { useDoctorQuery as useLiveQuery } from '../../hooks/useDoctorQuery';
import {
  fetchAdminDoctors,
  inviteAdminDoctor,
  sendDoctorPasswordLink,
  setAdminDoctorLogin,
} from '../../lib/adminApi';
import { colors } from '../../theme';
import { fs, scale as s } from '../../utils/responsive';

function status(doctor) {
  if (doctor.account?.disabled) return ['Disabled', colors.danger];
  if (doctor.account) return [doctor.account.lastSignIn ? 'Active' : 'Invited', colors.brand];
  if (doctor.signsIn) return ['Active', colors.brand];
  return ['No login', colors.muted];
}

export default function AdminDoctorsScreen() {
  const loader = useCallback(fetchAdminDoctors, []);
  const { data, error, loading, reload } = useLiveQuery(loader);
  const [selected, setSelected] = useState(null);
  const [email, setEmail] = useState('');
  const [saving, setSaving] = useState(false);
  const [sheetError, setSheetError] = useState('');

  function open(doctor) {
    setSheetError('');
    setEmail(doctor.email || '');
    setSelected(doctor);
  }

  async function run(task, success) {
    setSaving(true);
    setSheetError('');
    try {
      const result = await task();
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

  const account = selected?.account;

  return (
    <AdminScreen title="Doctor Logins" subtitle="Clinic managers add doctors; you give them access">
      <StateNotice
        loading={loading && !data}
        error={error}
        onRetry={reload}
        empty={data && !data.length ? 'No doctors yet. A clinic manager adds them.' : ''}
      />
      {(data || []).map((doctor) => {
        const [tag, tagColor] = status(doctor);
        return (
          <ListCard
            key={doctor.id}
            leading={
              <PersonImage
                uri={doctor.photo}
                style={{ width: s(48), height: s(48), borderRadius: s(24), marginRight: s(12) }}
              />
            }
            title={doctor.name}
            line={doctor.specialty}
            subline={doctor.branchName}
            tag={tag}
            tagColor={tagColor}
            onPress={() => open(doctor)}
          />
        );
      })}

      <Sheet visible={Boolean(selected)} title={selected?.name || ''} error={sheetError} onClose={() => setSelected(null)}>
        <Row label="Branch" value={selected?.branchName} />
        <Row label="Status" value={selected ? status(selected)[0] : ''} />
        {account ? (
          <>
            <Row label="Email" value={account.email} />
            {[
              ['Email password link', () => run(() => sendDoctorPasswordLink(selected.id), emailNote), colors.brand],
              [
                account.disabled ? 'Enable login' : 'Disable login',
                () => run(() => setAdminDoctorLogin(selected.id, !account.disabled)),
                colors.danger,
              ],
            ].map(([label, onPress, color]) => (
              <Pressable
                key={label}
                accessibilityRole="button"
                disabled={saving}
                onPress={onPress}
                style={{ marginTop: s(16), alignItems: 'center' }}
              >
                <Text style={{ fontSize: fs(12), fontWeight: '700', color }}>{label}</Text>
              </Pressable>
            ))}
            {account.disabled ? null : (
              <Text style={{ marginTop: s(12), fontSize: fs(10), color: colors.muted }}>
                While a login is disabled, the clinic manager confirms this doctor's bookings.
              </Text>
            )}
          </>
        ) : (
          <>
            <Field
              label="Doctor's email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <PrimaryButton
              label="Send Invitation"
              loading={saving}
              disabled={!email.trim()}
              onPress={() => run(() => inviteAdminDoctor(selected.id, email.trim()), emailNote)}
              style={{ marginTop: s(16), width: '100%' }}
            />
          </>
        )}
      </Sheet>
    </AdminScreen>
  );
}
