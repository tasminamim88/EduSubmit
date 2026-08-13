import axios from 'axios';
import Cookies from 'js-cookie';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api',
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = Cookies.get('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Redirect to login on 401
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && typeof window !== 'undefined') {
      Cookies.remove('token');
      Cookies.remove('role');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export default api;

// ── Auth ──────────────────────────────────────────────────────────────────────
export const login = (email: string, password: string) =>
  api.post('/auth/login', { email, password });

// ── Admin ─────────────────────────────────────────────────────────────────────
export const getUsers = (role?: string) =>
  api.get('/admin/users', { params: role ? { role } : {} });

export const createUser = (data: object) => api.post('/auth/register', data);
export const deleteUser = (id: string) => api.delete(`/admin/users/${id}`);

export const getClasses = () => api.get('/admin/classes');
export const createClass = (data: object) => api.post('/admin/classes', data);

export const getSubjects = (classId: string) =>
  api.get(`/admin/classes/${classId}/subjects`);
export const createSubject = (classId: string, data: object) =>
  api.post(`/admin/classes/${classId}/subjects`, data);

export const assignTeacher = (subjectId: string, teacherId: string) =>
  api.post(`/admin/subjects/${subjectId}/teachers`, { teacherId });
export const enrollStudent = (classId: string, studentId: string) =>
  api.post(`/admin/classes/${classId}/students`, { studentId });

export const adminGetAllAssignments = () => api.get('/admin/assignments');
export const adminGetAllSubmissions = () => api.get('/admin/submissions');

// ── Teacher ───────────────────────────────────────────────────────────────────
export const getMyAssignmentsTeacher = () => api.get('/teacher/assignments');
export const getMySubjects = () => api.get('/teacher/subjects');
export const createAssignment = (data: object) =>
  api.post('/teacher/assignments', data);
export const updateAssignment = (id: string, data: object) =>
  api.put(`/teacher/assignments/${id}`, data);
export const deleteAssignment = (id: string) =>
  api.delete(`/teacher/assignments/${id}`);

export const getSubmissionsForAssignment = (assignmentId: string) =>
  api.get(`/teacher/assignments/${assignmentId}/submissions`);
export const gradeSubmission = (submissionId: string, data: object) =>
  api.put(`/teacher/submissions/${submissionId}/grade`, data);
export const deleteSubmissionTeacher = (submissionId: string) =>
  api.delete(`/teacher/submissions/${submissionId}`);

// ── Student ───────────────────────────────────────────────────────────────────
export const getMyAssignmentsStudent = () => api.get('/student/assignments');
export const getAssignmentDetail = (id: string) =>
  api.get(`/student/assignments/${id}`);
export const submitAnswer = (assignmentId: string, answer: string) =>
  api.post(`/student/assignments/${assignmentId}/submit`, { answer });
export const updateSubmission = (submissionId: string, answer: string) =>
  api.put(`/student/submissions/${submissionId}`, { answer });
export const getMySubmissions = () => api.get('/student/submissions');
export const deleteSubmissionStudent = (submissionId: string) =>
  api.delete(`/student/submissions/${submissionId}`);
