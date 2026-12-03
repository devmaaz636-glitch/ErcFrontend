import { View } from 'react-native';
import Text from '../components/AppText';
import { AdminScreen } from '../components/admin/AdminUI';
import { cardStyle } from '../components/doctor/DoctorUI';
import { colors } from '../theme';
import { fs, scale as s } from '../utils/responsive';

/**
 * A plain description of what the app does with data, matching the code. It is
 * not the clinic's legal privacy policy: that needs its own reviewed text.
 */
const SECTIONS = [
  [
    'What we keep',
    'Your name, email, phone, gender and region; your appointments; the allergies, medications and files you or your doctor add; and your notifications.',
  ],
  [
    'Who can see it',
    'Your doctors see your contact details, medical information and the files attached to appointments with them. Clinic managers see your name, contact details and appointments at their clinic. Head office sees your name on appointments, not your contact details or medical information.',
  ],
  ['Why we keep it', 'To book and manage your appointments, support your treatment and send you updates about them.'],
  [
    'Deleting your account',
    'You can delete your account under Security & Privacy. Your profile, medical information, files and notifications are removed. Past visits are kept without your name or details.',
  ],
  ['Questions', 'Contact your clinic to ask about your data or to correct it.'],
];

export default function DataPrivacyScreen() {
  return (
    <AdminScreen title="Your Data" subtitle="How Enfield Royal Clinics uses it">
      {SECTIONS.map(([title, body]) => (
        <View key={title} style={[cardStyle, { marginTop: s(12) }]}>
          <Text style={{ fontSize: fs(13), fontWeight: '700', color: colors.ink }}>{title}</Text>
          <Text style={{ marginTop: s(6), fontSize: fs(12), lineHeight: s(18), color: colors.desc }}>{body}</Text>
        </View>
      ))}
    </AdminScreen>
  );
}
