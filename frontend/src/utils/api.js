// src/api.js
// All backend API calls are here. Import this wherever you need data.

const BASE_URL = 'http://localhost:5000/api';

// Helper: get token from localStorage
function getToken() {
  return localStorage.getItem('token');
}

// Helper: standard headers
function headers(isFormData = false) {
  const h = { Authorization: `Bearer ${getToken()}` };
  if (!isFormData) h['Content-Type'] = 'application/json';
  return h;
}

// ===================== AUTH =====================

export async function registerUser(data) {
  const res = await fetch(`${BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return res.json();
}

export async function loginUser(data) {
  const res = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return res.json();
}

export async function getMe() {
  const res = await fetch(`${BASE_URL}/auth/me`, { headers: headers() });
  return res.json();
}

export async function updateProfile(data) {
  const res = await fetch(`${BASE_URL}/auth/profile`, {
    method: 'PUT',
    headers: headers(),
    body: JSON.stringify(data),
  });
  return res.json();
}

export async function deleteAccount() {
  const res = await fetch(`${BASE_URL}/auth/profile`, {
    method: 'DELETE',
    headers: headers(),
  });
  return res.json();
}

// ===================== NOTIFICATIONS =====================

export async function getNotifications() {
  const res = await fetch(`${BASE_URL}/notifications`, { headers: headers() });
  return res.json();
}

export async function markNotificationAsRead(id) {
  const res = await fetch(`${BASE_URL}/notifications/${id}/read`, {
    method: 'PUT',
    headers: headers(),
  });
  return res.json();
}

export async function markAllNotificationsAsRead() {
  const res = await fetch(`${BASE_URL}/notifications/read-all`, {
    method: 'PUT',
    headers: headers(),
  });
  return res.json();
}

export async function clearNotifications() {
  const res = await fetch(`${BASE_URL}/notifications`, {
    method: 'DELETE',
    headers: headers(),
  });
  return res.json();
}

// ===================== ANALYTICS =====================

export async function getInstructorAnalytics() {
  const res = await fetch(`${BASE_URL}/analytics/instructor`, { headers: headers() });
  return res.json();
}



// ===================== COURSES =====================

export async function getCourses(params = {}) {
  const query = new URLSearchParams(params).toString();
  const res = await fetch(`${BASE_URL}/courses?${query}`);
  return res.json();
}

export async function getCourse(id) {
  const res = await fetch(`${BASE_URL}/courses/${id}`);
  return res.json();
}

export async function createCourse(data) {
  const res = await fetch(`${BASE_URL}/courses`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify(data),
  });
  return res.json();
}

export async function updateCourse(id, data) {
  const res = await fetch(`${BASE_URL}/courses/${id}`, {
    method: 'PUT',
    headers: headers(),
    body: JSON.stringify(data),
  });
  return res.json();
}

export async function deleteCourse(id) {
  const res = await fetch(`${BASE_URL}/courses/${id}`, {
    method: 'DELETE',
    headers: headers(),
  });
  return res.json();
}

export async function checkEnrollment(courseId) {
  const res = await fetch(`${BASE_URL}/courses/${courseId}/enroll`, { headers: headers() });
  return res.json();
}

export async function enrollCourse(courseId) {
  const res = await fetch(`${BASE_URL}/courses/${courseId}/enroll`, {
    method: 'POST',
    headers: headers(),
  });
  return res.json();
}

export async function getEnrolledCourses() {
  const res = await fetch(`${BASE_URL}/courses/my/enrolled`, { headers: headers() });
  return res.json();
}

export async function getMyCourses() {
  const res = await fetch(`${BASE_URL}/courses/my/created`, { headers: headers() });
  return res.json();
}

// ===================== LESSONS =====================

export async function addLesson(formData) {
  const res = await fetch(`${BASE_URL}/lessons`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${getToken()}` }, // no Content-Type for FormData
    body: formData,
  });
  return res.json();
}

export async function deleteLesson(id) {
  const res = await fetch(`${BASE_URL}/lessons/${id}`, {
    method: 'DELETE',
    headers: headers(),
  });
  return res.json();
}

export async function updateProgress(lessonId, data) {
  const res = await fetch(`${BASE_URL}/lessons/${lessonId}/progress`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify(data),
  });
  return res.json();
}

export async function getLessonProgress(lessonId) {
  const res = await fetch(`${BASE_URL}/lessons/${lessonId}/progress`, { headers: headers() });
  return res.json();
}

// ===================== ASSESSMENTS =====================

export async function createAssessment(data) {
  const res = await fetch(`${BASE_URL}/assessments`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify(data),
  });
  return res.json();
}

export async function getAssessment(id) {
  const res = await fetch(`${BASE_URL}/assessments/${id}`, { headers: headers() });
  return res.json();
}

export async function submitQuiz(assessmentId, answers) {
  const formData = new FormData();
  formData.append('answers', JSON.stringify(answers));
  const res = await fetch(`${BASE_URL}/assessments/${assessmentId}/submit`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${getToken()}` },
    body: formData,
  });
  return res.json();
}

export async function submitAssignment(assessmentId, file) {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch(`${BASE_URL}/assessments/${assessmentId}/submit`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${getToken()}` },
    body: formData,
  });
  return res.json();
}

export async function getSubmissions(assessmentId) {
  const res = await fetch(`${BASE_URL}/assessments/${assessmentId}/submissions`, { headers: headers() });
  return res.json();
}

export async function gradeSubmission(submissionId, marks_obtained) {
  const res = await fetch(`${BASE_URL}/assessments/submissions/${submissionId}/grade`, {
    method: 'PUT',
    headers: headers(),
    body: JSON.stringify({ marks_obtained }),
  });
  return res.json();
}

// ===================== FORUM =====================

export async function getThreads(course_id) {
  const query = course_id ? `?course_id=${course_id}` : '';
  const res = await fetch(`${BASE_URL}/forum${query}`);
  return res.json();
}

export async function getThread(id) {
  const res = await fetch(`${BASE_URL}/forum/${id}`);
  return res.json();
}

export async function createThread(data) {
  const res = await fetch(`${BASE_URL}/forum`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify(data),
  });
  return res.json();
}

export async function replyToThread(threadId, data) {
  const res = await fetch(`${BASE_URL}/forum/${threadId}/reply`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify(data),
  });
  return res.json();
}

export async function voteThread(threadId, vote_type) {
  const res = await fetch(`${BASE_URL}/forum/${threadId}/vote`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ vote_type }),
  });
  return res.json();
}

export async function deleteThread(threadId) {
  const res = await fetch(`${BASE_URL}/forum/${threadId}`, {
    method: 'DELETE',
    headers: headers(),
  });
  return res.json();
}

export async function deleteReply(replyId) {
  const res = await fetch(`${BASE_URL}/forum/replies/${replyId}`, {
    method: 'DELETE',
    headers: headers(),
  });
  return res.json();
}

// ===================== CATEGORIES =====================

export async function getCategories() {
  const res = await fetch(`${BASE_URL}/categories`);
  return res.json();
}

export async function createCategory(category_name) {
  const res = await fetch(`${BASE_URL}/categories`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ category_name }),
  });
  return res.json();
}

export async function resetPasswordOnFailure(email, new_password) {
  const res = await fetch(`${BASE_URL}/auth/reset-on-failure`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, new_password }),
  });
  return res.json();
}
