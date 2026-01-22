import type { User } from './types';

const API_BASE = '/api';

function getToken(): string | null {
  return localStorage.getItem('token');
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  
  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || 'Request failed');
  }
  
  return res.json();
}

export const api = {
  // Auth
  login: (email: string, password: string) =>
    request<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  
  me: () => request<User>('/auth/me'),

  // Teacher
  getClasses: () => request<any[]>('/teacher/classes'),
  getClass: (id: number) => request<any>(`/teacher/classes/${id}`),
  createClass: (name: string) =>
    request<any>('/teacher/classes', {
      method: 'POST',
      body: JSON.stringify({ name }),
    }),
  createAssignment: (classId: number, title: string, skillId: number, problemCount: number) =>
    request<any>(`/teacher/classes/${classId}/assignments`, {
      method: 'POST',
      body: JSON.stringify({ title, skill_id: skillId, problem_count: problemCount }),
    }),
  getClassAssignments: (classId: number) =>
    request<any[]>(`/teacher/classes/${classId}/assignments`),
  getAssignment: (id: number) => request<any>(`/teacher/assignments/${id}`),
  getStudent: (id: number) => request<any>(`/teacher/students/${id}`),
  getSkills: () => request<any[]>('/teacher/skills'),

  // Student
  getStudentAssignments: () => request<any[]>('/student/assignments'),
  getStudentAssignment: (id: number) => request<any>(`/student/assignments/${id}`),
  submitAnswer: (problemId: number, answer: string) =>
    request<{ is_correct: boolean; correct_answer?: string; new_mastery?: number }>(`/student/problems/${problemId}/submit`, {
      method: 'POST',
      body: JSON.stringify({ answer }),
    }),
  getProgress: () => request<any[]>('/student/progress'),
  joinClass: (joinCode: string) =>
    request<{ message: string; class_id: number; class_name: string }>('/student/join', {
      method: 'POST',
      body: JSON.stringify({ join_code: joinCode }),
    }),

  // AI
  getHint: (problemId: number) =>
    request<{ hint_text: string }>('/ai/hint', {
      method: 'POST',
      body: JSON.stringify({ problem_id: problemId }),
    }),
  getExplanation: (problemId: number, studentAnswer: string) =>
    request<{ explanation_text: string }>('/ai/explain', {
      method: 'POST',
      body: JSON.stringify({ problem_id: problemId, student_answer: studentAnswer }),
    }),
  getStudentSummary: (studentId: number) =>
    request<any>('/ai/student_summary', {
      method: 'POST',
      body: JSON.stringify({ student_id: studentId }),
    }),
};
