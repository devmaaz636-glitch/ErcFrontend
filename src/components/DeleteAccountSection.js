import { useState } from 'react';
import { Alert, Pressable, TextInput, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Text from './AppText';
import { useSession } from '../context/SessionContext';
import { authErrorMessage, deleteAccount, usesPassword } from '../lib/auth';
import { colors } from '../theme';
import { fs, scale as s } from '../utils/responsive';

/** Patients only: permanently delete the account, after confirming who they are. */
export default function DeleteAccountSection() {
  const navigation = useNavigation();
  const { clearSession } = useSession();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const needsPassword = usesPassword();

  async function remove() {
    setError('');
    if (needsPassword && !password) {
      setError('Enter your password to continue.');
      return;
    }
    setBusy(true);
    try {
      await deleteAccount(password);
      navigation.reset({ index: 0, routes: [{ name: 'SignIn', params: { loggedOut: true } }] });
      await clearSession();
      Alert.alert('Account deleted', 'Your account and personal details were removed.');
    } catch (deleteError) {
      setError(authErrorMessage(deleteError));
      setBusy(false);
    }
  }

  return (
    <View
      style={{ marginTop: s(32), borderTopWidth: 1, borderTopColor: '#EFE5DB', paddingTop: s(18) }}
    >
      <Text style={{ fontSize: fs(14), fontWeight: '700', color: colors.ink }}>Delete account</Text>
      <Text style={{ marginTop: s(6), fontSize: fs(12), lineHeight: s(18), color: colors.desc }}>
        This removes your profile, medical information and uploaded files, and cancels your upcoming
        appointments. The clinic keeps a record of past visits without your name or details. It
        cannot be undone.
      </Text>

      {open ? (
        <>
          {needsPassword ? (
            <TextInput
              accessibilityLabel="Password to delete account"
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                setError('');
              }}
              placeholder="Your password"
              placeholderTextColor={colors.muted}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              allowFontScaling={false}
              style={{
                marginTop: s(12),
                height: s(52),
                borderRadius: 14,
                backgroundColor: '#fff',
                paddingHorizontal: s(14),
                fontSize: fs(14),
                color: colors.ink,
              }}
            />
          ) : null}
          {error ? (
            <Text style={{ marginTop: s(10), fontSize: fs(12), color: colors.danger }}>{error}</Text>
          ) : null}
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={remove}
            style={{
              marginTop: s(14),
              height: s(52),
              borderRadius: 999,
              backgroundColor: colors.danger,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: busy ? 0.6 : 1,
            }}
          >
            <Text style={{ fontSize: fs(15), fontWeight: '700', color: '#fff' }}>
              {busy ? 'Deleting...' : 'Permanently Delete'}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={() => {
              setOpen(false);
              setPassword('');
              setError('');
            }}
            style={{ alignItems: 'center', marginTop: s(14) }}
          >
            <Text style={{ fontSize: fs(13), fontWeight: '700', color: colors.desc }}>Keep my account</Text>
          </Pressable>
        </>
      ) : (
        <Pressable accessibilityRole="button" onPress={() => setOpen(true)} style={{ marginTop: s(12) }}>
          <Text style={{ fontSize: fs(13), fontWeight: '700', color: colors.danger }}>Delete my account</Text>
        </Pressable>
      )}
    </View>
  );
}
