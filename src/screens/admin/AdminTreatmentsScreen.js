import { useCallback, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Text from '../../components/AppText';
import { AdminScreen, Choice, Field, ListCard, Sheet } from '../../components/admin/AdminUI';
import { StateNotice } from '../../components/doctor/DoctorUI';
import { PrimaryButton } from '../../components/ui';
import { useDoctorQuery as useLiveQuery } from '../../hooks/useDoctorQuery';
import { fetchAdminTreatments, retireAdminTreatment, saveAdminTreatment } from '../../lib/adminApi';
import { colors } from '../../theme';
import { fs, scale as s } from '../../utils/responsive';

const EMPTY = { name: '', department: '', description: '', durationMin: '', sessions: '', price: '' };

export default function AdminTreatmentsScreen() {
  const loader = useCallback(fetchAdminTreatments, []);
  const { data, error, loading, reload } = useLiveQuery(loader);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const open = (item) => {
    setFormError('');
    setForm(
      item
        ? {
            id: item.id,
            name: item.name,
            department: item.department,
            description: item.description || '',
            durationMin: String(item.durationMin),
            sessions: String(item.sessions),
            price: String(item.price),
          }
        : { ...EMPTY }
    );
  };
  const set = (key) => (value) => setForm((prev) => ({ ...prev, [key]: value }));

  async function run(task) {
    setSaving(true);
    setFormError('');
    try {
      await task();
      setForm(null);
      await reload();
    } catch (taskError) {
      setFormError(taskError.message);
    } finally {
      setSaving(false);
    }
  }

  const retire = () =>
    Alert.alert('Retire treatment', 'Patients can no longer book it. Existing bookings are not changed.', [
      { text: 'Keep it', style: 'cancel' },
      { text: 'Retire', style: 'destructive', onPress: () => run(() => retireAdminTreatment(form.id)) },
    ]);

  const complete = form && form.name.trim() && form.department && form.durationMin && form.sessions && form.price !== '';

  return (
    <AdminScreen title="Treatment Catalog" subtitle="Base prices in AED; branches show their own currency">
      <PrimaryButton label="Add Treatment" size="sm" onPress={() => open(null)} style={{ marginTop: s(14), width: '100%' }} />
      <StateNotice
        loading={loading && !data}
        error={error}
        onRetry={reload}
        empty={data && !data.items.length ? 'No base treatments yet.' : ''}
      />
      {(data?.items || []).map((t) => (
        <ListCard
          key={t.id}
          leading={
            <View
              style={{
                width: s(40),
                height: s(40),
                borderRadius: s(20),
                backgroundColor: colors.brandSoft,
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: s(12),
              }}
            >
              <Ionicons name="medical-outline" size={s(18)} color={colors.brand} />
            </View>
          }
          title={t.name}
          line={`${t.department} · ${t.durationMin} min · ${t.sessions} session(s)`}
          tag={`AED ${Math.round(t.price).toLocaleString('en-US')}`}
          onPress={() => open(t)}
        />
      ))}

      <Sheet visible={Boolean(form)} title={form?.id ? 'Edit Treatment' : 'Add Treatment'} error={formError} onClose={() => setForm(null)}>
        <Field label="Treatment name" value={form?.name || ''} onChangeText={set('name')} />
        <Choice label="Department" options={data?.departments || []} value={form?.department} onChange={set('department')} />
        <Field label="Description" value={form?.description || ''} onChangeText={set('description')} multiline />
        <Field label="Duration in minutes" value={form?.durationMin || ''} onChangeText={set('durationMin')} keyboardType="number-pad" />
        <Field label="Number of sessions" value={form?.sessions || ''} onChangeText={set('sessions')} keyboardType="number-pad" />
        <Field label="Price in AED" value={form?.price || ''} onChangeText={set('price')} keyboardType="decimal-pad" />
        <PrimaryButton
          label="Save Treatment"
          loading={saving}
          disabled={!complete}
          onPress={() => run(() => saveAdminTreatment(form.id, form))}
          style={{ marginTop: s(16), width: '100%' }}
        />
        {form?.id ? (
          <Pressable accessibilityRole="button" onPress={retire} style={{ marginTop: s(14), alignItems: 'center' }}>
            <Text style={{ fontSize: fs(12), fontWeight: '700', color: colors.danger }}>Retire treatment</Text>
          </Pressable>
        ) : null}
      </Sheet>
    </AdminScreen>
  );
}
