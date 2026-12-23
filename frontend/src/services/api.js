const API_BASE = '/api';

export function getToken() {
  return localStorage.getItem('ps4_token');
}

export function setToken(token) {
  if (token) {
    localStorage.setItem('ps4_token', token);
  } else {
    localStorage.removeItem('ps4_token');
  }
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      detail = data.detail || detail;
    } catch {
      // ignore parse errors
    }
    throw new Error(detail);
  }

  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('text/csv')) {
    return res.text();
  }
  return res.json();
}

export const api = {
  // Auth
  registerStudent: (payload) =>
    request('/auth/student/register', { method: 'POST', body: JSON.stringify(payload) }),
  registerTeacher: (payload) =>
    request('/auth/teacher/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  me: () => request('/auth/me'),

  // Subjects
  getSubjects: () => request('/subjects'),
  getSubjectTopics: (subjectId) => request(`/subjects/${subjectId}/topics`),
  getTopicConcepts: (subjectId, topicId) =>
    request(`/subjects/${subjectId}/topics/${topicId}/concepts`),

  // Student
  getStudentDashboard: () => request('/students/dashboard'),
  getStudentProfile: () => request('/students/profile'),
  getStudentSubjects: () => request('/students/subjects'),
  getStudentProgress: () => request('/students/progress'),
  getStudentMastery: (subjectId) =>
    request(`/students/mastery${subjectId ? `?subject_id=${encodeURIComponent(subjectId)}` : ''}`),
  getStudentAttempts: (subjectId) =>
    request(`/students/attempts${subjectId ? `?subject_id=${encodeURIComponent(subjectId)}` : ''}`),
  getStudentAssessments: () => request('/students/assessments'),

  // Assessments
  startAssessment: (subjectId, topicId = null) =>
    request('/assessments/start', {
      method: 'POST',
      body: JSON.stringify({ subject_id: subjectId, topic_id: topicId }),
    }),
  getNextQuestion: (assessmentId) => request(`/assessments/${assessmentId}/next-question`),
  submitAnswer: (payload) =>
    request('/assessments/submit-answer', { method: 'POST', body: JSON.stringify(payload) }),
  completeAssessment: (assessmentId) =>
    request(`/assessments/${assessmentId}/complete`, { method: 'POST' }),
  getAssessmentResult: (assessmentId) => request(`/assessments/${assessmentId}/result`),
  getCycleProgress: (subjectId) => request(`/assessments/cycles/${subjectId}`),

  // Teacher
  getTeacherDashboard: () => request('/teachers/dashboard'),
  getAssignedStudents: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, v);
    });
    const qStr = qs.toString();
    return request(`/teachers/students${qStr ? `?${qStr}` : ''}`);
  },
  getTeacherStudentProfile: (studentId) => request(`/teachers/students/${studentId}`),
  exportStudentCsv: (studentId) => request(`/teachers/students/${studentId}/export-csv`),
  getClassAnalytics: () => request('/analytics/overview'),
};
