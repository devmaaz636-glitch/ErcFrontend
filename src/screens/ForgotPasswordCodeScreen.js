import { useEffect, useRef, useState } from 'react';
import { Pressable } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { authErrorMessage, requestPasswordReset, verifyPasswordResetCode } from '../lib/auth';
import Text from '../components/AppText';
import { scale as s, fs } from '../utils/responsive';
import {
  BROWN,
  MUTED,
  ErrorText,
  Field,
  ForgotPasswordShell,
  PrimaryButton,
} from '../components/ForgotPasswordShell';

export default function ForgotPasswordCodeScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const email = route.params?.email || '';
  const from = route.params?.from || 'signin';
  const headerTitle = route.params?.headerTitle || 'Change Password';
  const showBell = from === 'security';
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const busy = useRef(false);
  const [checking, setChecking] = useState(false);
  const [resending, setResending] = useState(false);
  const [resent, setResent] = useState(false);
  const [wait, setWait] = useState(Number(route.params?.cooldownSeconds) || 60);

  useEffect(() => {
    if (wait <= 0) return undefined;
    const timer = setTimeout(() => setWait((current) => current - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  async function onResend() {
    if (wait > 0 || resending || !email) return;
    setResending(true);
    setResent(false);
    setError('');
    try {
      const result = await requestPasswordReset(email);
      setCode('');
      setResent(true);
      setWait(Number(result?.cooldownSeconds) || 60);
    } catch (err) {
      setError(authErrorMessage(err));
      setWait(Number(err?.response?.data?.retryAfterSeconds) || 0);
    } finally {
      setResending(false);
    }
  }

  async function onContinue() {
    if (!email) {
      navigation.replace('ForgotPassword', { from, headerTitle });
      return;
    }
    if (!String(code).trim()) {
      setError('Enter the verification code.');
      return;
    }
    if (busy.current) return;
    busy.current = true;
    setChecking(true);
    setResent(false);
    setError('');
    try {
      const result = await verifyPasswordResetCode(email, code);
      if (!result?.resetToken) {
        throw new Error('Could not verify the code. Try again.');
      }
      navigation.navigate('ForgotPasswordNew', {
        email,
        resetToken: result.resetToken,
        from,
        headerTitle,
      });
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      busy.current = false;
      setChecking(false);
    }
  }

  return (
    <ForgotPasswordShell
      onBack={() => navigation.goBack()}
      headerTitle={headerTitle}
      showBell={showBell}
      title="Enter Code"
      subtitle={`If an account exists for ${email}, we have emailed it a 6-digit code.`}
    >
      <Field
        label="Code"
        value={code}
        onChangeText={setCode}
        placeholder="445601"
        keyboardType="number-pad"
        maxLength={6}
        showClear
        onClear={() => setCode('')}
      />
      <ErrorText message={error} />
      <PrimaryButton label="Continue" onPress={onContinue} loading={checking} />
      {resent ? (
        <Text style={{ marginTop: s(14), textAlign: 'center', fontSize: fs(12), color: MUTED }}>
          A new code has been requested. Only the newest code works.
        </Text>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: wait > 0 || resending }}
        disabled={wait > 0 || resending}
        onPress={onResend}
        hitSlop={10}
        style={{ marginTop: s(16), alignItems: 'center' }}
      >
        <Text style={{ fontSize: fs(13), fontWeight: '700', color: wait > 0 ? MUTED : BROWN }}>
          {resending ? 'Sending...' : wait > 0 ? `Resend code in ${wait}s` : 'Resend code'}
        </Text>
      </Pressable>
    </ForgotPasswordShell>
  );
}
