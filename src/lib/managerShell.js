/**
 * Empty manager payloads shown while the first request is in flight.
 * They deliberately contain no records: everything visible comes from the API.
 */

export function createEmptyManagerDashboard(branchId) {
  return {
    clinic: { id: branchId || '', name: '', city: '', region: '' },
    stats: [],
    appointments: [],
    appointmentRequests: [],
    pendingApprovals: 0,
    doctors: [],
    treatments: [],
  };
}

export const createEmptyManagerAppointments = () => ({ stats: [], items: [] });

export const createEmptyManagerRequests = () => ({
  items: [],
  counts: { all: 0, pending: 0, approved: 0, rescheduled: 0, rejected: 0 },
});
