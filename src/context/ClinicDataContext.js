import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  clinicErrorMessage,
  fetchManagerAppointmentRequests,
  fetchManagerAppointments,
  fetchManagerDashboard,
} from '../lib/clinic';
import { useSession } from './SessionContext';

/** Clinic-manager data. Everything shown comes from the API; nothing is pre-filled. */
const ClinicDataContext = createContext(null);

const EMPTY = {
  dashboard: null,
  appointments: { stats: [], items: [] },
  appointmentRequests: { items: [], counts: { all: 0, pending: 0, approved: 0, rescheduled: 0, rejected: 0 } },
};

export function ClinicDataProvider({ children }) {
  const { user, ready } = useSession();
  const isManager = user?.role === 'clinic_manager';
  const [data, setData] = useState(EMPTY);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [loadedOnce, setLoadedOnce] = useState(false);
  const inFlight = useRef(null);
  const owner = useRef(null);

  const refresh = useCallback(async () => {
    if (!isManager) return null;
    if (inFlight.current) return inFlight.current;
    const uid = user.uid;
    const job = (async () => {
      setLoading(true);
      try {
        const [dashboard, appointments, appointmentRequests] = await Promise.all([
          fetchManagerDashboard(),
          fetchManagerAppointments(),
          fetchManagerAppointmentRequests(),
        ]);
        // A different account may have signed in while this was loading.
        if (owner.current !== uid) return null;
        const next = { dashboard, appointments, appointmentRequests };
        setData(next);
        setError('');
        setLoadedOnce(true);
        return next;
      } catch (loadError) {
        setError(clinicErrorMessage(loadError));
        return null;
      } finally {
        setLoading(false);
        inFlight.current = null;
      }
    })();
    inFlight.current = job;
    return job;
  }, [isManager, user?.uid]);

  useEffect(() => {
    owner.current = isManager ? user.uid : null;
    inFlight.current = null;
    setData(EMPTY);
    setError('');
    setLoadedOnce(false);
    if (ready && isManager) refresh();
  }, [ready, isManager, user?.uid, refresh]);

  const applyAppointmentRequestUpdate = useCallback((item) => {
    if (!item?.id) return;
    setData((current) => ({
      ...current,
      appointmentRequests: {
        ...current.appointmentRequests,
        items: current.appointmentRequests.items.map((row) => (row.id === item.id ? { ...row, ...item } : row)),
      },
    }));
  }, []);

  const value = useMemo(
    () => ({
      ...data,
      loading,
      error,
      loadedOnce,
      isManager,
      refresh,
      ensureManagerHomeReady: refresh,
      applyAppointmentRequestUpdate,
    }),
    [data, loading, error, loadedOnce, isManager, refresh, applyAppointmentRequestUpdate]
  );

  return <ClinicDataContext.Provider value={value}>{children}</ClinicDataContext.Provider>;
}

export function useClinicData() {
  const context = useContext(ClinicDataContext);
  if (!context) throw new Error('useClinicData must be used within ClinicDataProvider.');
  return context;
}
