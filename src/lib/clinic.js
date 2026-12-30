import { api } from './api';
import { auth } from './firebase';

/** Tracks the current authenticated token lifecycle for manager/admin API calls. */
let managerTokenPrimed = false;

async function authHeaders({ forceRefresh = false } = {}) {
  const user = auth.currentUser;
  if (!user) {
    const error = new Error('Sign in required.');
    error.code = 'auth/required';
    throw error;
  }
  // Sign-in and the role-recovery flow already refresh claims explicitly.
  // Forcing every first clinic request added another network round trip before
  // the admin dashboard could load.
  const token = await user.getIdToken(forceRefresh);
  managerTokenPrimed = true;
  return { Authorization: `Bearer ${token}` };
}

function unwrap(error) {
  const message =
    error?.response?.data?.message ||
    error?.message ||
    'Could not load clinic data.';
  const err = new Error(message);
  err.code = error?.response?.data?.error || error?.code || 'CLINIC_ERROR';
  err.status = error?.response?.status;
  return err;
}

async function get(path) {
  const headers = await authHeaders();
  let lastError;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const { data } = await api.get(path, { headers });
      return data;
    } catch (error) {
      lastError = error;
      const status = error?.response?.status;
      const retryable =
        !status || status >= 500 || error?.code === 'ECONNABORTED' || error?.message === 'Network Error';
      if (!retryable || attempt === 1) break;
      await new Promise((resolve) => setTimeout(resolve, 400));
    }
  }
  throw unwrap(lastError);
}

async function getManager(path) {
  const headers = await authHeaders({ forceRefresh: false });
  try {
    const { data } = await api.get(path, { headers });
    return data;
  } catch (error) {
    throw unwrap(error);
  }
}

export async function fetchManagerDashboard() {
  return getManager('/api/manager/dashboard');
}

export async function fetchManagerAppointments() {
  return getManager('/api/manager/appointments');
}

export async function fetchManagerAppointmentRequests() {
  return getManager('/api/manager/appointment-requests');
}

export async function fetchManagerTreatments() {
  return getManager('/api/manager/treatments');
}

export async function fetchManagerTreatment(id) {
  const data = await get(`/api/manager/treatments/${encodeURIComponent(id)}`);
  return data.item;
}

export async function createManagerTreatment(body) {
  const headers = await authHeaders();
  try {
    const { data } = await api.post('/api/manager/treatments', body, { headers });
    return data.item;
  } catch (error) {
    throw unwrap(error);
  }
}

export async function updateManagerTreatment(id, body) {
  const headers = await authHeaders();
  try {
    const { data } = await api.patch(
      `/api/manager/treatments/${encodeURIComponent(id)}`,
      body,
      { headers }
    );
    return data.item;
  } catch (error) {
    throw unwrap(error);
  }
}

export async function deleteManagerTreatment(id) {
  const headers = await authHeaders();
  try {
    const { data } = await api.delete(`/api/manager/treatments/${encodeURIComponent(id)}`, {
      headers,
    });
    return data.item;
  } catch (error) {
    throw unwrap(error);
  }
}

export async function fetchManagerSlots(doctorId, date) {
  const data = await get(
    `/api/manager/availability?doctorId=${encodeURIComponent(doctorId)}&date=${encodeURIComponent(date)}`
  );
  return data.slots || [];
}

export async function fetchManagerDoctors() {
  return getManager('/api/manager/doctors');
}

export async function fetchManagerPatients() {
  return getManager('/api/manager/patients');
}

export async function fetchManagerPatient(id, { region } = {}) {
  const query = region ? `?region=${encodeURIComponent(region)}` : '';
  const data = await get(`/api/manager/patients/${encodeURIComponent(id)}${query}`);
  return data.item;
}

export async function fetchManagerAlerts() {
  return getManager('/api/manager/alerts');
}

export async function fetchManagerAlert(id) {
  const data = await get(`/api/manager/alerts/${encodeURIComponent(id)}`);
  return data.item;
}

export async function updateManagerAlert(id, body) {
  const headers = await authHeaders();
  try {
    const { data } = await api.patch(
      `/api/manager/alerts/${encodeURIComponent(id)}`,
      body,
      { headers }
    );
    return data.item;
  } catch (error) {
    throw unwrap(error);
  }
}

export async function createDoctorScheduleRequest(body) {
  const headers = await authHeaders();
  try {
    const { data } = await api.post('/api/doctor/schedule-requests', body, { headers });
    return data.item;
  } catch (error) {
    throw unwrap(error);
  }
}

export async function fetchManagerDoctor(id) {
  const data = await get(`/api/manager/doctors/${encodeURIComponent(id)}`);
  return data.item;
}

async function mutateDoctor(method, path, body) {
  const headers = await authHeaders();
  try {
    const { data } = await api.request({ method, url: path, data: body, headers });
    return data.item;
  } catch (error) {
    throw unwrap(error);
  }
}

export function createManagerDoctor(body) {
  return mutateDoctor('post', '/api/manager/doctors', body);
}

/** Gives an existing doctor of this branch a sign-in; they are emailed a link to set a password. */
export async function inviteManagerDoctor(id, email) {
  const headers = await authHeaders();
  try {
    const { data } = await api.post(`/api/manager/doctors/${encodeURIComponent(id)}/login`, { email }, { headers });
    return data;
  } catch (error) {
    throw unwrap(error);
  }
}

export function updateManagerDoctor(id, body) {
  return mutateDoctor('patch', `/api/manager/doctors/${encodeURIComponent(id)}`, body);
}

export function deleteManagerDoctor(id) {
  return mutateDoctor('delete', `/api/manager/doctors/${encodeURIComponent(id)}`);
}

export async function fetchManagerAppointmentRequest(id) {
  const data = await get(`/api/manager/appointment-requests/${encodeURIComponent(id)}`);
  return data.item;
}

export async function updateManagerAppointmentRequest(id, body) {
  const headers = await authHeaders();
  try {
    const { data } = await api.patch(
      `/api/manager/appointment-requests/${encodeURIComponent(id)}`,
      body,
      { headers }
    );
    return data.item;
  } catch (error) {
    throw unwrap(error);
  }
}

export function clinicErrorMessage(error) {
  if (error?.code === 'auth/required' || error?.status === 401) {
    return 'Sign in again to load clinic data.';
  }
  return error?.message || 'Could not load clinic data.';
}
