import { useCallback } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import Text from '../../components/AppText';
import PersonImage from '../../components/PersonImage';
import { AdminScreen } from '../../components/admin/AdminUI';
import { StateNotice, StatusChip, cardStyle } from '../../components/doctor/DoctorUI';
import { PrimaryButton } from '../../components/ui';
import { useDoctorQuery as useLiveQuery } from '../../hooks/useDoctorQuery';
import { fetchAdminAppointment } from '../../lib/adminApi';
import { colors } from '../../theme';
import { fs, scale as s } from '../../utils/responsive';

/** "11:00 AM" plus "45 Min" gives "11:00 AM - 11:45 AM". */
function timeRange(time = '', duration = '') {
  const match = String(time).match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  const minutes = parseInt(duration, 10);
  if (!match || !minutes) return time;
  const hour = (Number(match[1]) % 12) + (match[3].toUpperCase() === 'PM' ? 12 : 0);
  const total = hour * 60 + Number(match[2]) + minutes;
  const end = Math.floor(total / 60) % 24;
  return `${time} - ${end % 12 || 12}:${String(total % 60).padStart(2, '0')} ${end >= 12 ? 'PM' : 'AM'}`;
}

function Section({ title, children }) {
  return (
    <>
      <Text style={{ fontSize: fs(14), fontWeight: '700', color: colors.ink, marginTop: s(18), marginBottom: s(8) }}>
        {title}
      </Text>
      <View style={cardStyle}>{children}</View>
    </>
  );
}

function MetaRow({ icon, label, value, children, last }) {
  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: s(8), borderBottomWidth: last ? 0 : 1, borderBottomColor: '#F1E7DD' }}
    >
      <Ionicons name={icon} size={s(14)} color={colors.brand} style={{ marginRight: s(8) }} />
      <Text style={{ flex: 1, fontSize: fs(12), color: colors.desc }}>{label}</Text>
      {children || (
        <Text style={{ fontSize: fs(12), fontWeight: '600', color: colors.ink, textAlign: 'right', maxWidth: '62%' }}>
          {value || '—'}
        </Text>
      )}
    </View>
  );
}

function PersonRow({ photo, name, subtitle }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <PersonImage uri={photo} style={{ width: s(40), height: s(40), borderRadius: s(20), marginRight: s(12) }} />
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: fs(13), fontWeight: '700', color: colors.brand }} numberOfLines={1}>
          {name}
        </Text>
        <Text style={{ fontSize: fs(10), color: colors.desc, marginTop: 2 }} numberOfLines={1}>
          {subtitle}
        </Text>
      </View>
    </View>
  );
}

export default function AdminAppointmentScreen() {
  const navigation = useNavigation();
  const id = useRoute().params?.appointmentId;
  const loader = useCallback(() => fetchAdminAppointment(id), [id]);
  const { data, error, loading, reload } = useLiveQuery(loader);
  const day = data ? new Date(`${data.date}T00:00:00`).toLocaleDateString('en-US', { weekday: 'long' }) : '';

  return (
    <AdminScreen
      title={data?.treatment || 'Appointment Details'}
      subtitle={data?.department ? `Department: ${data.department}` : ''}
    >
      <StateNotice loading={loading && !data} error={error} onRetry={reload} />
      {data ? (
        <>
          <Section title="Appointment Details">
            <Text style={{ fontSize: fs(12), fontWeight: '600', color: colors.ink }}>
              {data.requestId} · {data.branchName}
            </Text>
          </Section>

          <Section title="Appointment Overview">
            <MetaRow icon="information-circle-outline" label="Status">
              <StatusChip status={data.status} />
            </MetaRow>
            <MetaRow icon="calendar-outline" label="Day" value={day} />
            <MetaRow icon="today-outline" label="Date" value={data.dateLabel} />
            <MetaRow icon="time-outline" label="Time" value={timeRange(data.time, data.duration)} last={!data.cancelReason} />
            {data.cancelReason ? (
              <MetaRow icon="close-circle-outline" label="Cancel reason" value={data.cancelReason} last />
            ) : null}
          </Section>

          <Section title="Patient">
            <PersonRow name={data.patientName} subtitle="Contact details stay with the clinic" />
          </Section>

          <Section title="Doctor Information">
            <PersonRow photo={data.doctorPhoto} name={data.doctorName} subtitle={data.doctorSpecialty || data.department} />
          </Section>

          <Section title="Booking Information">
            <MetaRow icon="document-text-outline" label="Appointment ID" value={data.requestId} />
            <MetaRow
              icon="create-outline"
              label="Booking Date"
              value={data.createdAt ? new Date(data.createdAt).toLocaleDateString('en-US') : ''}
            />
            <MetaRow icon="business-outline" label="Clinic" value={data.branchName} />
            <MetaRow icon="location-outline" label="Region" value={data.region} />
            <MetaRow icon="pricetag-outline" label="Price" value={data.priceLabel} last />
          </Section>

          <PrimaryButton
            label="Back To Appointments"
            onPress={() => navigation.goBack()}
            style={{ marginTop: s(22), width: '100%' }}
          />
        </>
      ) : null}
    </AdminScreen>
  );
}
