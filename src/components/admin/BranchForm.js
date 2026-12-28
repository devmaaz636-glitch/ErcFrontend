import { useEffect, useState } from 'react';
import { PrimaryButton } from '../ui';
import { Choice, Field, Sheet } from './AdminUI';
import { scale as s } from '../../utils/responsive';

const EMPTY = { name: '', city: '', region: '', address: '', phone: '', email: '', timeZone: '' };

export default function BranchForm({ visible, branch, regions, onClose, onSubmit }) {
  const [values, setValues] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!visible) return;
    setError('');
    setValues(branch ? Object.fromEntries(Object.keys(EMPTY).map((k) => [k, branch[k] || ''])) : EMPTY);
  }, [visible, branch]);

  const set = (key) => (value) => setValues((prev) => ({ ...prev, [key]: value }));

  async function save() {
    setSaving(true);
    setError('');
    try {
      await onSubmit(values);
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Sheet visible={visible} title={branch ? 'Edit Branch' : 'Add Branch'} error={error} onClose={onClose}>
      <Field label="Branch name" value={values.name} onChangeText={set('name')} />
      <Field label="City" value={values.city} onChangeText={set('city')} />
      <Choice label="Region" options={regions} value={values.region} onChange={set('region')} />
      <Field label="Address" value={values.address} onChangeText={set('address')} multiline />
      <Field label="Time zone (for example Asia/Dubai)" value={values.timeZone} onChangeText={set('timeZone')} autoCapitalize="none" />
      <Field label="Phone" value={values.phone} onChangeText={set('phone')} keyboardType="phone-pad" />
      <Field label="Email" value={values.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" />
      <PrimaryButton
        label="Save Branch"
        loading={saving}
        disabled={!values.name.trim() || !values.city.trim() || !values.region || !values.address.trim()}
        onPress={save}
        style={{ marginTop: s(16), width: '100%' }}
      />
    </Sheet>
  );
}
