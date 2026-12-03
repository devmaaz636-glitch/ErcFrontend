import { auth } from './firebase';
import { api } from './api';

async function request(method, url, { data, params } = {}) {
  try {
    const user = auth.currentUser;
    if (!user) throw new Error('Please sign in again.');
    const headers = { Authorization: `Bearer ${await user.getIdToken()}` };
    const response = await api.request({ method, url: `/api/admin${url}`, data, params, headers });
    return response.data;
  } catch (error) {
    throw new Error(error?.response?.data?.message || error?.message || 'Something went wrong.');
  }
}

const regionParams = (region) => (region ? { region } : {});

export const fetchAdminDashboard = (region) => request('get', '/dashboard', { params: regionParams(region) });
export const fetchAdminAppointments = (region) => request('get', '/appointments', { params: regionParams(region) });
export const fetchAdminAppointment = async (id) => (await request('get', `/appointments/${id}`)).item;
export const fetchAdminBranches = (region) => request('get', '/branches', { params: regionParams(region) });
export const fetchAdminBranch = async (id) => (await request('get', `/branches/${id}`)).item;
export const createAdminBranch = (data) => request('post', '/branches', { data });
export const updateAdminBranch = (id, data) => request('patch', `/branches/${id}`, { data });
export const setAdminQuota = (branchId, treatmentId, target) =>
  request('put', `/branches/${branchId}/quotas/${treatmentId}`, { data: { target } });
export const fetchAdminManagers = async () => (await request('get', '/managers')).items;
export const inviteAdminManager = (data) => request('post', '/managers', { data });
export const updateAdminManager = (uid, data) => request('patch', `/managers/${uid}`, { data });
export const sendManagerPasswordLink = (uid) => request('post', `/managers/${uid}/password-link`);
export const fetchAdminDoctors = async () => (await request('get', '/doctors')).items;
export const inviteAdminDoctor = (id, email) => request('post', `/doctors/${id}/login`, { data: { email } });
export const setAdminDoctorLogin = (id, disabled) => request('patch', `/doctors/${id}/login`, { data: { disabled } });
export const sendDoctorPasswordLink = (id) => request('post', `/doctors/${id}/login/password-link`);
export const fetchAdminTreatments = () => request('get', '/treatments');
export const saveAdminTreatment = (id, data) =>
  request(id ? 'patch' : 'post', id ? `/treatments/${id}` : '/treatments', { data });
export const retireAdminTreatment = (id) => request('delete', `/treatments/${id}`);
