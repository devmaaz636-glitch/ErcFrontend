import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import BottomTabBar from '../components/BottomTabBar';
import AdminHomeScreen from '../screens/admin/AdminHomeScreen';
import AdminAppointmentsScreen from '../screens/admin/AdminAppointmentsScreen';
import AdminBranchesScreen from '../screens/admin/AdminBranchesScreen';
import ProfileTabScreen from '../screens/ProfileTabScreen';
import { colors } from '../theme';

const Tab = createBottomTabNavigator();

export default function MainTabs() {
  return (
    <Tab.Navigator
      tabBar={(props) => <BottomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        // Soft cross-fade between tabs (iOS + Android).
        animation: 'fade',
        // Keep tabs live so shared unread badges update on every screen.
        freezeOnBlur: false,
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tab.Screen name="Home" component={AdminHomeScreen} options={{ title: 'Home' }} />
      <Tab.Screen
        name="AppointmentsTab"
        component={AdminAppointmentsScreen}
        options={{ title: 'Appointments' }}
      />
      <Tab.Screen name="BranchesTab" component={AdminBranchesScreen} options={{ title: 'Branches' }} />
      <Tab.Screen name="ProfileTab" component={ProfileTabScreen} options={{ title: 'Profile' }} />
    </Tab.Navigator>
  );
}
