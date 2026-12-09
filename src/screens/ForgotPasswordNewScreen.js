import { useRef, useState } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Text from '../components/AppText';
import { authErrorMessage, saveNewPassword } from '../lib/auth';
import { passwordProblem } from '../lib/passwordReset';
import { notifyPasswordChanged } from '../lib/notifyEvents';
import {
  BROWN,
  ErrorText,
  Field,
  ForgotPasswordShell,
  MUTED,
  PrimaryButton,
} from '../components/ForgotPasswordShell';
import { scale as s, fs } from '../utils/responsive';

function SuccessModal({ visible, onDone, buttonLabel }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onDone}>
      <View
        style={{
          flex: 1,
          backgroundColor: 'rgba(26, 22, 20, 0.35)',
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: s(24),
        }}
      >
        <View
          style={{
            width: '100%',
            maxWidth: 360,
            backgroundColor: '#fff',
            borderRadius: 24,
            paddingHorizontal: s(22),
            paddingTop: s(18),
            paddingBottom: s(22),
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close"
            onPress={onDone}
            hitSlop={10}
            style={{ alignSelf: 'flex-end' }}
          >
            <Ionicons name="close" size={s(20)} color={MUTED} />
          </Pressable>

          <Text
            style={{
              textAlign: 'center',
              fontSize: fs(18),
              fontWeight: '700',
              color: BROWN,
              marginTop: s(4),
            }}
          >
            Password Updated
          </Text>

          <View
            style={{
              width: s(72),
              height: s(72),
              borderRadius: s(36),
              backgroundColor: '#22C55E',
              alignItems: 'center',
              justifyContent: 'center',
              alignSelf: 'center',
              marginTop: s(22),
              marginBottom: s(14),
            }}
          >
            <Ionicons name="checkmark" size={s(36)} color="#fff" />
          </View>

          <Text style={{ textAlign: 'center', fontSize: fs(12), color: MUTED, marginBottom: s(22) }}>
            Your Password is Updated...
          </Text>

          <Pressable
            accessibilityRole="button"
            onPress={onDone}
            style={{
              height: s(50),
              borderRadius: 999,
              backgroundColor: BROWN,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ fontSize: fs(15), fontWeight: '700', color: '#fff' }}>{buttonLabel}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

export default function ForgotPasswordNewScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const email = route.params?.email || '';
  const resetToken = route.params?.resetToken || '';
  const from = route.params?.from || 'signin';
  const headerTitle = route.params?.headerTitle || 'Change Password';
  const showBell = from === 'security';
  const fromSecurity = from === 'security';

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');
  const [successOpen, setSuccessOpen] = useState(false);
  const busy = useRef(false);
  const [saving, setSaving] = useState(false);

  function finish() {
    if (fromSecurity) {
      navigation.reset({
        index: 0,
        routes: [{ name: 'MainTabs', params: { screen: 'ProfileTab' } }],
      });
      return;
    }
    navigation.reset({ index: 0, routes: [{ name: 'SignIn' }] });
  }

  async function onSave() {
    if (!email || !resetToken) {
      navigation.replace('ForgotPassword', { from, headerTitle });
      return;
    }
    const problem = passwordProblem(password);
    if (problem) {
      setError(problem);
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    if (busy.current) return;
    busy.current = true;
    setSaving(true);
    setError('');
    try {
      await saveNewPassword(email, password, resetToken);
      notifyPasswordChanged({ fromSecurity }).catch(() => {});
      setSuccessOpen(true);
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  return (
    <>
      <ForgotPasswordShell
        onBack={() => navigation.goBack()}
        headerTitle={headerTitle}
        showBell={showBell}
        title="New Password"
        subtitle="Choose a new password with at least 8 characters, a letter and a number."
      >
        <Field
          label="New Password"
          value={password}
          onChangeText={setPassword}
          placeholder="At least 8 characters"
          secureTextEntry={!showPassword}
          trailing={
            <Pressable
              accessibilityRole="button"
              hitSlop={8}
              onPress={() => setShowPassword((current) => !current)}
              style={{ marginLeft: 8 }}
            >
              <Ionicons
                name={showPassword ? 'eye-outline' : 'eye-off-outline'}
                size={s(18)}
                color={MUTED}
              />
            </Pressable>
          }
        />
        <Field
          label="Confirm Password"
          value={confirm}
          onChangeText={setConfirm}
          placeholder="Repeat your new password"
          secureTextEntry={!showConfirm}
          trailing={
            <Pressable
              accessibilityRole="button"
              hitSlop={8}
              onPress={() => setShowConfirm((current) => !current)}
              style={{ marginLeft: 8 }}
            >
              <Ionicons
                name={showConfirm ? 'eye-outline' : 'eye-off-outline'}
                size={s(18)}
                color={MUTED}
              />
            </Pressable>
          }
        />
        <ErrorText message={error} />
        <PrimaryButton label="Save" onPress={onSave} loading={saving} />
      </ForgotPasswordShell>

      <SuccessModal
        visible={successOpen}
        onDone={finish}
        buttonLabel={fromSecurity ? 'Back To Profile' : 'Back To Sign In'}
      />
    </>
  );
}
