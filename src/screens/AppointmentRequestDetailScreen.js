import PersonImage from '../components/PersonImage';
import { useEffect, useMemo, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { Image } from 'expo-image';
import { Modal, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Text from '../components/AppText';
import BookingCalendar, {
  formatAppointmentWhen,
  toDateKey,
} from '../components/BookingCalendar';
import { useClinicData } from '../context/ClinicDataContext';
import { useSession } from '../context/SessionContext';
import {
  fetchClinicAppointmentRequest,
  fetchManagerAppointmentRequest,
  updateManagerAppointmentRequest,
  fetchManagerSlots,
} from '../lib/clinic';
import { BRAND_BG, brandButtonBg, brandButtonText, managerDashboard as theme } from '../theme';
import { fs, scale as s, useTopPadding } from '../utils/responsive';


function formatDate(value) {
  if (!value) return '—';
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
}

function InfoRow({ icon, label, value, last = false }) {
  return (
    <View style={{
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: s(6),
      borderBottomWidth: last ? 0 : 1,
      borderBottomColor: theme.colors.border,
    }}>
      <View style={{
        width: s(25),
        height: s(25),
        borderRadius: s(13),
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: s(9),
        backgroundColor: theme.colors.requestIcon,
      }}>
        <Ionicons name={icon} size={s(14)} color="#fff" />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: theme.colors.secondaryText, fontSize: fs(8, 7) }}>{label}</Text>
        <Text style={{ color: theme.colors.text, fontSize: fs(10, 8), fontWeight: '500', marginTop: 2 }}>
          {value}
        </Text>
      </View>
    </View>
  );
}


function Section({ title, children, style }) {
  return (
    <View style={style}>
      {title ? (
        <Text style={{ color: theme.colors.text, fontSize: fs(12), fontWeight: '700', marginBottom: s(8) }}>
          {title}
        </Text>
      ) : null}
      {children}
    </View>
  );
}

function Card({ children, style }) {
  return (
    <View style={[{
      backgroundColor: theme.colors.card,
      borderRadius: s(theme.radius.requestCard),
      paddingHorizontal: s(12),
      paddingVertical: s(10),
    }, style]}>
      {children}
    </View>
  );
}

export default function AppointmentRequestDetailScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const topPad = useTopPadding(10);
  const requestId = route.params?.requestId;
  const seededRequest = route.params?.request || null;
  const { applyAppointmentRequestUpdate, refresh } = useClinicData();
  const { user } = useSession();
  const isManager =
    user?.role === 'clinic_manager' ||
    user?.role === 'clinicmanager' ||
    user?.role === 'manager';
  const [request, setRequest] = useState(seededRequest);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [rescheduling, setRescheduling] = useState(false);
  const [reasonModal, setReasonModal] = useState(false);
  const [outcome, setOutcome] = useState(null);
  const [reason, setReason] = useState('');
  const [date, setDate] = useState(seededRequest?.requestedDate || '');
  const [time, setTime] = useState(seededRequest?.requestedTime || '');

  useEffect(() => {
    let active = true;
    const load = isManager
      ? fetchManagerAppointmentRequest(requestId)
      : fetchClinicAppointmentRequest(requestId);
    load
      .then((item) => {
        if (!active || !item) return;
        setRequest(item);
        setDate(item.requestedDate || '');
        setTime(item.requestedTime || '');
        setError('');
      })
      .catch((err) => {
        if (!active) return;
        if (seededRequest) {
          setRequest(seededRequest);
          setDate(seededRequest.requestedDate || '');
          setTime(seededRequest.requestedTime || '');
          return;
        }
        setError(err.message || 'Could not load appointment request.');
      });
    return () => {
      active = false;
    };
  }, [requestId, isManager, seededRequest]);

  const statusLabel = useMemo(() => {
    const status = String(request?.status || 'pending');
    if (status === 'rescheduled' || status === 'reschedule') return 'Reschedule';
    if (status === 'approved') return 'Confirmed';
    if (status === 'rejected') return 'Canceled';
    return status.charAt(0).toUpperCase() + status.slice(1);
  }, [request?.status]);

  async function review(action, extra = {}) {
    setSaving(true);
    setError('');
    try {
      const item = await updateManagerAppointmentRequest(requestId, { action, ...extra });
      setRequest(item);
      applyAppointmentRequestUpdate?.(item);
      refresh?.({ silent: true, force: true }).catch(() => {});
      setRescheduling(false);
      setReasonModal(false);
      if (action === 'approve') {
        setOutcome('approved');
      } else if (action === 'reject') {
        setOutcome('rejected');
      } else if (action === 'reschedule') {
        setOutcome('delivered');
      }
    } catch (err) {
      setError(err.message || 'Could not update appointment request.');
    } finally {
      setSaving(false);
    }
  }

  const canReview = isManager && ['pending', 'rescheduled', 'approved'].includes(request?.status);
  const [slots, setSlots] = useState([]);

  useEffect(() => {
    let active = true;
    setSlots([]);
    if (!rescheduling || !request?.doctorId || !date) return undefined;
    fetchManagerSlots(request.doctorId, date)
      .then((next) => active && setSlots(next))
      .catch((err) => active && setError(err.message || 'Could not load free times.'));
    return () => {
      active = false;
    };
  }, [rescheduling, request?.doctorId, date]);

  function closeOutcome() {
    setOutcome(null);
    navigation.goBack();
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.page }}>
      <StatusBar style="dark" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: topPad - s(2),
          paddingHorizontal: s(21),
          paddingBottom: s(28),
          alignItems: 'center',
        }}
      >
        <View style={{ width: '100%', maxWidth: theme.layout.maxWidth }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: s(19) }}>
            <Pressable
              onPress={() => navigation.goBack()}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              style={{ width: s(40), height: s(40), borderRadius: s(20), backgroundColor: theme.colors.card, alignItems: 'center', justifyContent: 'center' }}
            >
              <Ionicons name="chevron-back" size={s(19)} color={theme.colors.secondaryText} />
            </Pressable>
            <View style={{ flex: 1, marginLeft: s(10) }}>
              <Text style={{ color: theme.colors.text, fontSize: fs(15), fontWeight: '500' }}>Appointment Details</Text>
              <Text style={{ color: theme.colors.secondaryText, fontSize: fs(8, 7), marginTop: 2 }}>
                Request ID: {request?.appointmentId || request?.id || '—'}
              </Text>
            </View>
            <View style={{ backgroundColor: theme.colors.pendingSoft, borderRadius: s(8), paddingHorizontal: s(10), paddingVertical: s(4) }}>
              <Text style={{ color: theme.colors.pending, fontSize: fs(7, 7), fontWeight: '600' }}>{statusLabel}</Text>
            </View>
          </View>

          {error ? (
            <Pressable onPress={() => setError('')} style={{ marginBottom: s(10) }}>
              <Text style={{ color: '#E5484D', fontSize: fs(9), textAlign: 'center' }}>{error}</Text>
            </Pressable>
          ) : null}

          {request ? (
            <>
              <Section title="Patient Information">
                <Card>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <PersonImage style={{ width: s(38), height: s(38), borderRadius: s(19), marginRight: s(11) }} />
                    <View>
                      <Text style={{ color: theme.colors.text, fontSize: fs(11, 9), fontWeight: '500' }}>{request.patient || 'Patient'}</Text>
                      <Text style={{ color: theme.colors.secondaryText, fontSize: fs(8, 7), marginTop: 3 }}>{request.patientEmail || 'No email on file'}</Text>
                      <Text style={{ color: theme.colors.secondaryText, fontSize: fs(8, 7), marginTop: 3 }}>{request.patientPhone || 'Phone unavailable'}</Text>
                    </View>
                  </View>
                </Card>
              </Section>

              <Section title="" style={{ marginTop: s(15) }}>
                <Card>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Image source={require('../../assets/treatmentdetail.png')} contentFit="cover" style={{ width: s(38), height: s(38), borderRadius: s(19), marginRight: s(11) }} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: theme.colors.text, fontSize: fs(11, 9), fontWeight: '500' }}>{request.treatment || 'Treatment'}</Text>
                      <Text style={{ color: theme.colors.secondaryText, fontSize: fs(8, 7), marginTop: 3 }}>Department: {request.department || 'General'}</Text>
                    </View>
                  </View>
                  <View style={{ flexDirection: 'row', marginTop: s(11) }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: theme.colors.text, fontSize: fs(8, 7) }}>Duration</Text>
                      <Text style={{ color: theme.colors.secondaryText, fontSize: fs(8, 7), marginTop: 4 }}>{request.duration || '—'}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: theme.colors.text, fontSize: fs(8, 7) }}>Treatment Price</Text>
                      <Text style={{ color: theme.colors.secondaryText, fontSize: fs(8, 7), marginTop: 4 }}>{request.priceLabel || '—'}</Text>
                    </View>
                  </View>
                </Card>
              </Section>

              <Section title="Selected Doctor" style={{ marginTop: s(24) }}>
                <Card>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <PersonImage style={{ width: s(45), height: s(42), marginRight: s(10) }} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: theme.colors.text, fontSize: fs(10, 8), fontWeight: '600' }}>{request.doctor || 'Doctor'}</Text>
                      <Text style={{ color: theme.colors.secondaryText, fontSize: fs(8, 7), marginTop: 3 }}>{request.doctorSpecialty || 'Specialist'}</Text>
                    </View>
                    <View style={{ backgroundColor: theme.colors.pendingSoft, borderRadius: s(8), paddingHorizontal: s(7), paddingVertical: s(3) }}>
                      <Text style={{ color: theme.colors.pending, fontSize: fs(7, 7) }}>Requested doctor</Text>
                    </View>
                  </View>
                </Card>
              </Section>

              <Section title="Appointment Schedule" style={{ marginTop: s(24) }}>
                <Card>
                  <InfoRow
                    icon="calendar-outline"
                    label="Day"
                    value={formatAppointmentWhen(request).day}
                  />
                  <InfoRow
                    icon="today-outline"
                    label="Requested Date"
                    value={formatDate(request.requestedDate)}
                  />
                  <InfoRow icon="time-outline" label="Requested Time" value={request.requestedTime || '—'} />
                  <InfoRow icon="business-outline" label="Branch" value={request.branch || 'Assigned branch'} last />
                </Card>
                {rescheduling ? (
                <View style={{ marginTop: s(12) }}>
                  <BookingCalendar
                    title="Choose booking date"
                    selectedDate={toDateKey(date || request.requestedDate || new Date())}
                    minDate={rescheduling ? toDateKey(new Date()) : undefined}
                    onSelect={(next) => {
                      if (!rescheduling) return;
                      setDate(next);
                      setTime('');
                    }}
                  />
                </View>
                ) : null}
              </Section>


              {canReview && !rescheduling ? (
                <>
                  {request.canApprove ? (
                  <Pressable
                    disabled={saving}
                    onPress={() => review('approve')}
                    style={[
                      {
                        height: s(34),
                        borderRadius: s(18),
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginTop: s(23),
                      },
                      brandButtonBg,
                    ]}
                  >
                    <Text style={[{ fontSize: fs(10), fontWeight: '500' }, brandButtonText]}>
                      {saving ? 'Updating…' : 'Approve Request'}
                    </Text>
                  </Pressable>
                  ) : request.status !== 'approved' ? (
                    <Text style={{ marginTop: s(18), textAlign: 'center', fontSize: fs(10), color: theme.colors.secondaryText }}>
                      Waiting for {request.doctor} to confirm.
                    </Text>
                  ) : null}
                  <Pressable
                    disabled={saving}
                    onPress={() => {
                      setRescheduling(true);
                      const today = toDateKey(new Date());
                      const requested = request.requestedDate || today;
                      setDate(requested < today ? today : requested);
                      setTime('');
                    }}
                    style={{ height: s(34), borderRadius: s(18), backgroundColor: theme.colors.card, alignItems: 'center', justifyContent: 'center', marginTop: s(10) }}
                  >
                    <Text style={{ color: theme.colors.secondaryText, fontSize: fs(10), fontWeight: '500' }}>Reschedule</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Decline appointment request"
                    disabled={saving}
                    onPress={() => review('reject')}
                    style={{
                      height: s(34),
                      borderRadius: s(18),
                      borderWidth: 1,
                      borderColor: '#E5484D',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginTop: s(10),
                      opacity: saving ? 0.55 : 1,
                    }}
                  >
                    <Text style={{ color: '#E5484D', fontSize: fs(10), fontWeight: '600' }}>
                      Decline Request
                    </Text>
                  </Pressable>
                </>
              ) : null}

              {canReview && rescheduling ? (
                <Card style={{ marginTop: s(18) }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: s(4) }}>
                    <Text style={{ flex: 1, color: theme.colors.text, fontSize: fs(10), fontWeight: '600' }}>
                      Choose new schedule
                    </Text>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Close reschedule"
                      hitSlop={8}
                      onPress={() => setRescheduling(false)}
                      style={{
                        width: s(28),
                        height: s(28),
                        borderRadius: s(14),
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: theme.colors.page,
                      }}
                    >
                      <Ionicons name="close" size={s(14)} color={theme.colors.secondaryText} />
                    </Pressable>
                  </View>
                  <Text style={{ color: theme.colors.secondaryText, fontSize: fs(9), marginBottom: s(4) }}>
                    Selected date: {formatDate(date) || 'Pick from calendar above'}
                  </Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: s(6), marginTop: s(8) }}>
                    {slots.map((slot) => (
                      <Pressable
                        key={slot}
                        accessibilityRole="button"
                        onPress={() => setTime(slot)}
                        style={{
                          paddingHorizontal: s(10),
                          paddingVertical: s(6),
                          borderRadius: s(14),
                          backgroundColor: time === slot ? theme.colors.primary : theme.colors.page,
                        }}
                      >
                        <Text style={{ fontSize: fs(9), color: time === slot ? '#FFFFFF' : theme.colors.text }}>{slot}</Text>
                      </Pressable>
                    ))}
                    {date && !slots.length ? (
                      <Text style={{ fontSize: fs(9), color: theme.colors.secondaryText }}>
                        No free times on this day.
                      </Text>
                    ) : null}
                  </View>
                  <Pressable
                    disabled={saving || !date || !time.trim()}
                    onPress={() => setReasonModal(true)}
                    style={[
                      {
                        height: s(32),
                        borderRadius: s(17),
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginTop: s(12),
                        opacity: date && time.trim() ? 1 : 0.55,
                      },
                      brandButtonBg,
                    ]}
                  >
                    <Text style={[{ fontSize: fs(10) }, brandButtonText]}>Write Reason Of Reschedule</Text>
                  </Pressable>
                </Card>
              ) : null}
            </>
          ) : (
            <Card><Text style={{ color: theme.colors.secondaryText, fontSize: fs(10), textAlign: 'center' }}>Loading request…</Text></Card>
          )}
        </View>
      </ScrollView>

      <Modal visible={Boolean(outcome) || reasonModal} transparent animationType="fade" onRequestClose={() => setReasonModal(false)}>
        <View style={modalStyles.backdrop}>
          <View style={modalStyles.dialog}>
            {outcome ? (
              <>
                <Pressable accessibilityLabel="Close" onPress={closeOutcome} style={modalStyles.close}>
                  <Ionicons name="close" size={s(15)} color={theme.colors.secondaryText} />
                </Pressable>
                <View style={modalStyles.successIcon}>
                  <Ionicons name="checkmark" size={s(25)} color="#fff" />
                </View>
                <Text style={modalStyles.title}>
                  {outcome === 'approved'
                    ? 'Request Approved'
                    : outcome === 'rejected'
                      ? 'Request Declined'
                      : 'Your Message Delivered'}
                </Text>
                <Text style={modalStyles.subtitle}>
                  {outcome === 'rejected'
                    ? 'The appointment request has been declined.'
                    : 'The appointment decision has been recorded successfully.'}
                </Text>
                <Pressable onPress={closeOutcome} style={[modalStyles.primaryButton, brandButtonBg]}>
                  <Text style={[modalStyles.primaryButtonText, brandButtonText]}>Back To Appointments</Text>
                </Pressable>
              </>
            ) : (
              <>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Close"
                  hitSlop={8}
                  onPress={() => {
                    setReasonModal(false);
                    setRescheduling(false);
                  }}
                  style={modalStyles.close}
                >
                  <Ionicons name="close" size={s(15)} color={theme.colors.secondaryText} />
                </Pressable>
                <Text style={modalStyles.reasonTitle}>Write Reason Of Reschedule</Text>
                <TextInput
                  autoFocus
                  multiline
                  value={reason}
                  onChangeText={setReason}
                  placeholder="Write Here"
                  placeholderTextColor={theme.colors.tertiaryText}
                  textAlignVertical="top"
                  style={modalStyles.reasonInput}
                />
                <Pressable
                    disabled={saving || !reason.trim() || !time.trim()}
                  onPress={() => review('reschedule', {
                    requestedDate: date,
                    requestedTime: time,
                    reason: reason.trim(),
                  })}
                  style={[
                    modalStyles.primaryButton,
                    brandButtonBg,
                    (!reason.trim() || !time.trim() || saving) && { opacity: 0.55 },
                  ]}
                >
                  <Text style={[modalStyles.primaryButtonText, brandButtonText]}>
                    {saving ? 'Sending…' : 'Send To Patient'}
                  </Text>
                </Pressable>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const modalStyles = {
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.38)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: s(21),
  },
  dialog: {
    width: '100%',
    maxWidth: s(330),
    backgroundColor: theme.colors.card,
    borderRadius: s(9),
    paddingHorizontal: s(21),
    paddingTop: s(20),
    paddingBottom: s(17),
    alignItems: 'center',
  },
  close: {
    position: 'absolute',
    right: s(11),
    top: s(9),
    padding: s(4),
  },
  successIcon: {
    width: s(28),
    height: s(28),
    borderRadius: s(14),
    backgroundColor: '#0BAA0B',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: s(12),
  },
  title: {
    color: theme.colors.primary,
    fontSize: fs(13, 12),
    fontWeight: '500',
    textAlign: 'center',
  },
  subtitle: {
    color: theme.colors.tertiaryText,
    fontSize: fs(6, 6),
    marginTop: s(3),
    textAlign: 'center',
  },
  primaryButton: {
    width: '82%',
    height: s(30),
    borderRadius: s(16),
    backgroundColor: BRAND_BG,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: s(18),
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: fs(10, 9),
    fontWeight: '500',
  },
  reasonTitle: {
    width: '100%',
    color: theme.colors.text,
    fontSize: fs(14, 13),
    fontWeight: '500',
    marginBottom: s(10),
    paddingRight: s(24),
  },
  reasonInput: {
    width: '100%',
    height: s(126),
    borderWidth: 1,
    borderColor: '#E8E2DC',
    borderRadius: s(9),
    paddingHorizontal: s(10),
    paddingTop: s(10),
    color: theme.colors.text,
    fontSize: fs(9, 8),
  },
};
