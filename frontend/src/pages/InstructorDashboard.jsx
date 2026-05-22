// src/pages/InstructorDashboard.js
// The instructor "Studio" - manage courses, add lessons, create assessments

import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  getMyCourses, createCourse, updateCourse, deleteCourse,
  addLesson, deleteLesson, createAssessment, getCategories,
  getSubmissions, gradeSubmission, getCourse, getInstructorAnalytics,
  createCategory
} from '../utils/api';
import { useAuth } from '../context/AuthContext';

export default function InstructorDashboard() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('analytics');
  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState(null);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [courseDetail, setCourseDetail] = useState(null);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (!authLoading) {
      if (!user) navigate('/login');
      else if (user.role !== 'instructor') navigate('/dashboard/student');
      else {
        document.title = "Instructor Dashboard | EduStream";
        loadData();
      }
    }
  }, [user, authLoading, navigate]);

  async function loadData() {
    try {
      const [c, cats, stats] = await Promise.all([
        getMyCourses(), 
        getCategories(),
        getInstructorAnalytics()
      ]);
      setCourses(Array.isArray(c) ? c : []);
      setCategories(Array.isArray(cats) ? cats : []);
      setAnalytics(stats);
      setLoading(false);
    } catch (err) {
      console.error('Error loading instructor data:', err);
      setLoading(false);
    }
  }

  async function openCourse(course) {
    setSelectedCourse(course);
    const detail = await getCourse(course.course_id);
    setCourseDetail(detail);
    setTab('manage');
  }

  if (authLoading || loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh', flexDirection: 'column', gap: 20 }}>
      <div className="spinner" style={{ width: 50, height: 50, border: '4px solid var(--primary)', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
      <p style={{ fontWeight: 600, color: 'var(--text-muted)' }}>Preparing your studio...</p>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );

  return (
    <div className="page" style={{ maxWidth: 1200 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h1 style={{ fontSize: 32, fontWeight: 800 }}>🎬 Instructor Studio</h1>
      </div>

      {msg && <div className="alert alert-success">{msg}</div>}

      <div className="tabs">
        <button className={`tab-btn ${tab === 'analytics' ? 'active' : ''}`} onClick={() => setTab('analytics')}>🏠 Dashboard</button>
        <button className={`tab-btn ${tab === 'courses' ? 'active' : ''}`} onClick={() => setTab('courses')}>📦 My Studio</button>
        <button className={`tab-btn ${tab === 'create' ? 'active' : ''}`} onClick={() => setTab('create')}>➕ New Course</button>
        {selectedCourse && (
          <button className={`tab-btn ${tab === 'manage' ? 'active' : ''}`} onClick={() => setTab('manage')}>
            ⚙️ {selectedCourse.title.slice(0, 24)}...
          </button>
        )}
      </div>

      {/* Analytics Tab */}
      {tab === 'analytics' && analytics && (
        <div style={{ animation: 'fadeIn 0.5s ease' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 24, marginBottom: 40 }}>
            <div className="card" style={{ textAlign: 'center', padding: '32px 20px' }}>
              <div style={{ fontSize: 40, marginBottom: 12 }}>👥</div>
              <div style={{ fontSize: 32, fontWeight: 800, color: 'var(--primary)' }}>{analytics.summary.totalStudents}</div>
              <div style={{ color: 'var(--text-muted)', fontSize: 14, fontWeight: 600 }}>Total Students</div>
            </div>
            <div className="card" style={{ textAlign: 'center', padding: '32px 20px' }}>
              <div style={{ fontSize: 40, marginBottom: 12 }}>📚</div>
              <div style={{ fontSize: 32, fontWeight: 800, color: 'var(--success)' }}>{analytics.summary.totalCourses}</div>
              <div style={{ color: 'var(--text-muted)', fontSize: 14, fontWeight: 600 }}>Active Courses</div>
            </div>
            <div className="card" style={{ textAlign: 'center', padding: '32px 20px' }}>
              <div style={{ fontSize: 40, marginBottom: 12 }}>📈</div>
              <div style={{ fontSize: 32, fontWeight: 800, color: 'var(--warning)' }}>{Math.round(analytics.summary.avgCompletion)}%</div>
              <div style={{ color: 'var(--text-muted)', fontSize: 14, fontWeight: 600 }}>Avg. Completion</div>
            </div>
          </div>

          <div className="card">
            <h3 style={{ fontSize: 18, fontWeight: 800, marginBottom: 20 }}>📈 Enrollment Trends</h3>
            {analytics.trends.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', padding: '20px 0' }}>No new enrollments recently.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {analytics.trends.map((t, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 16px', background: 'var(--bg-body)', borderRadius: 10 }}>
                    <span style={{ fontWeight: 600 }}>{new Date(t.date).toLocaleDateString()}</span>
                    <span style={{ color: 'var(--primary)', fontWeight: 800 }}>+{t.count} students</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Course list */}
      {tab === 'courses' && (
        <div>
          {courses.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: 40, color: '#64748b' }}>
              <div style={{ fontSize: 40, marginBottom: 10 }}>🎬</div>
              <p>You haven't created any courses yet.</p>
              <button className="btn btn-primary" style={{ marginTop: 12 }} onClick={() => setTab('create')}>
                Create Your First Course
              </button>
            </div>
          ) : (
            <div className="card-grid">
              {courses.map(course => (
                <div key={course.course_id} className="card" style={{ cursor: 'default' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <strong style={{ fontSize: 15 }}>{course.title}</strong>
                    <span className={`badge ${course.is_published ? 'badge-green' : 'badge-gray'}`}>
                      {course.is_published ? 'Published' : 'Draft'}
                    </span>
                  </div>
                  <div style={{ fontSize: 13, color: '#64748b', marginBottom: 10 }}>
                    📹 {course.lesson_count} lessons · 👥 {course.student_count} students
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button className="btn btn-primary btn-sm" onClick={() => openCourse(course)}>⚙️ Manage</button>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={async () => {
                        await updateCourse(course.course_id, { is_published: !course.is_published });
                        setMsg(`Course ${course.is_published ? 'unpublished' : 'published'}!`);
                        loadData();
                        setTimeout(() => setMsg(''), 3000);
                      }}
                    >
                      {course.is_published ? '🔒 Unpublish' : '🌐 Publish'}
                    </button>
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={async () => {
                        if (window.confirm('Delete this course? This cannot be undone.')) {
                          await deleteCourse(course.course_id);
                          loadData();
                        }
                      }}
                    >
                      🗑️ Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Create course form */}
      {tab === 'create' && (
        <CreateCourseForm
          categories={categories}
          onCreated={() => { loadData(); setTab('courses'); setMsg('Course created! Now add lessons to it.'); setTimeout(() => setMsg(''), 4000); }}
          onRefreshCategories={loadData}
        />
      )}

      {/* Manage course */}
      {tab === 'manage' && selectedCourse && courseDetail && (
        <ManageCourse
          course={selectedCourse}
          courseDetail={courseDetail}
          categories={categories}
          onRefresh={async () => {
            const detail = await getCourse(selectedCourse.course_id);
            setCourseDetail(detail);
            loadData();
          }}
          setMsg={setMsg}
        />
      )}
    </div>
  );
}

function CreateCourseForm({ categories, onCreated, onRefreshCategories }) {
  const [form, setForm] = useState({ title: '', description: '', category_id: '', thumbnail_url: '' });
  const [showNewCat, setShowNewCat] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleCreateCategory() {
    if (!newCatName) return;
    const res = await createCategory(newCatName);
    if (res.category_id) {
      setForm({ ...form, category_id: res.category_id });
      setShowNewCat(false);
      setNewCatName('');
      // We need to refresh categories in parent
      onRefreshCategories(); 
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.title) { setError('Title is required.'); return; }
    setLoading(true);
    const data = await createCourse(form);
    if (data.error) setError(data.error);
    else onCreated();
    setLoading(false);
  }

  return (
    <div className="card" style={{ maxWidth: 600 }}>
      <h3 style={{ fontWeight: 700, marginBottom: 16 }}>Create New Course</h3>
      {error && <div className="alert alert-error">{error}</div>}
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Course Title *</label>
          <input className="form-control" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g. Introduction to Python" required />
        </div>
        <div className="form-group">
          <label>Description</label>
          <textarea className="form-control" rows={4} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="What will students learn?" />
        </div>
        <div className="form-row">
          <div className="form-group">
            <label>Category</label>
            {!showNewCat ? (
              <div style={{ display: 'flex', gap: 8 }}>
                <select className="form-control" value={form.category_id} onChange={e => setForm({ ...form, category_id: e.target.value })}>
                  <option value="">Select category</option>
                  {categories.map(c => <option key={c.category_id} value={c.category_id}>{c.category_name}</option>)}
                </select>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowNewCat(true)}>+ New</button>
              </div>
            ) : (
              <div style={{ display: 'flex', gap: 8 }}>
                <input 
                  className="form-control" 
                  value={newCatName} 
                  onChange={e => setNewCatName(e.target.value)} 
                  placeholder="New category name..." 
                />
                <button type="button" className="btn btn-primary btn-sm" onClick={handleCreateCategory}>Add</button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowNewCat(false)}>Cancel</button>
              </div>
            )}
          </div>
          <div className="form-group">
            <label>Thumbnail URL (optional)</label>
            <input className="form-control" value={form.thumbnail_url} onChange={e => setForm({ ...form, thumbnail_url: e.target.value })} placeholder="https://..." />
          </div>
        </div>
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Creating...' : '✅ Create Course'}
        </button>
      </form>
    </div>
  );
}

function ManageCourse({ course, courseDetail, categories, onRefresh, setMsg }) {
  const [tab, setTab] = useState('lessons');
  const [lessonForm, setLessonForm] = useState({ lesson_title: '', video: null, order_index: '' });
  const [assessForm, setAssessForm] = useState({
    title: '', type: 'quiz', instructions: '', due_date: '', total_marks: 100,
    questions: [{ question_text: '', option_a: '', option_b: '', option_c: '', option_d: '', correct_option: 'A', marks: 1 }]
  });
  const [loading, setLoading] = useState(false);
  const [gradeInputs, setGradeInputs] = useState({});

  async function handleAddLesson(e) {
    e.preventDefault();
    if (!lessonForm.lesson_title) return;
    setLoading(true);
    const formData = new FormData();
    formData.append('course_id', course.course_id);
    formData.append('lesson_title', lessonForm.lesson_title);
    formData.append('order_index', lessonForm.order_index || courseDetail.lessons.length + 1);
    if (lessonForm.video) formData.append('video', lessonForm.video);
    const data = await addLesson(formData);
    if (data.error) alert(data.error);
    else { setLessonForm({ lesson_title: '', video: null, order_index: '' }); onRefresh(); setMsg('Lesson added!'); setTimeout(() => setMsg(''), 3000); }
    setLoading(false);
  }

  async function handleCreateAssessment(e) {
    e.preventDefault();
    setLoading(true);
    const data = await createAssessment({ ...assessForm, course_id: course.course_id });
    if (data.error) alert(data.error);
    else { onRefresh(); setMsg('Assessment created!'); setTimeout(() => setMsg(''), 3000); }
    setLoading(false);
  }

  function addQuestion() {
    setAssessForm({
      ...assessForm,
      questions: [...assessForm.questions, { question_text: '', option_a: '', option_b: '', option_c: '', option_d: '', correct_option: 'A', marks: 1 }]
    });
  }

  function updateQuestion(idx, field, val) {
    const qs = [...assessForm.questions];
    qs[idx] = { ...qs[idx], [field]: val };
    setAssessForm({ ...assessForm, questions: qs });
  }

  return (
    <div>
      <h2 style={{ fontWeight: 800, marginBottom: 4 }}>⚙️ {course.title}</h2>
      <p style={{ color: '#64748b', marginBottom: 16, fontSize: 14 }}>
        {courseDetail.lessons?.length} lessons · {courseDetail.assessments?.length} assessments
      </p>

      <div className="tabs">
        <button className={`tab-btn ${tab === 'lessons' ? 'active' : ''}`} onClick={() => setTab('lessons')}>📹 Lessons</button>
        <button className={`tab-btn ${tab === 'assessments' ? 'active' : ''}`} onClick={() => setTab('assessments')}>📝 Assessments</button>
        <button className={`tab-btn ${tab === 'grades' ? 'active' : ''}`} onClick={() => setTab('grades')}>🏆 Grades</button>
      </div>

      {/* Lessons tab */}
      {tab === 'lessons' && (
        <div>
          <div className="card" style={{ marginBottom: 16 }}>
            <h4 style={{ fontWeight: 700, marginBottom: 12 }}>Current Lessons</h4>
            {courseDetail.lessons?.length === 0 ? (
              <p style={{ color: '#94a3b8' }}>No lessons yet. Add one below.</p>
            ) : courseDetail.lessons.map((l, i) => (
              <div key={l.lesson_id} className="lesson-item" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', background: '#f8fafc', borderRadius: 8, marginBottom: 8 }}>
                <span style={{ color: '#94a3b8', fontSize: 13, minWidth: 24 }}>{i + 1}.</span>
                <span style={{ flex: 1, fontWeight: 500 }}>{l.lesson_title}</span>
                {l.video_url && <span style={{ fontSize: 12, color: '#16a34a', background: '#ecfdf5', padding: '4px 8px', borderRadius: 6, fontWeight: 600 }}>✅ Video uploaded</span>}
                <button className="btn btn-danger btn-sm" style={{ padding: '6px 10px', marginLeft: 8, background: '#ef4444', color: '#fff', border: 'none', borderRadius: 6 }} onClick={async () => {
                  if (window.confirm('Delete this lesson?')) { await deleteLesson(l.lesson_id); onRefresh(); }
                }}>🗑️</button>
              </div>
            ))}
          </div>

          <div className="card">
            <h4 style={{ fontWeight: 700, marginBottom: 14 }}>Add New Lesson</h4>
            <form onSubmit={handleAddLesson}>
              <div className="form-row">
                <div className="form-group">
                  <label>Lesson Title *</label>
                  <input className="form-control" value={lessonForm.lesson_title} onChange={e => setLessonForm({ ...lessonForm, lesson_title: e.target.value })} placeholder="e.g. Variables in Python" required />
                </div>
                <div className="form-group">
                  <label>Order Number</label>
                  <input className="form-control" type="number" value={lessonForm.order_index} onChange={e => setLessonForm({ ...lessonForm, order_index: e.target.value })} placeholder={courseDetail.lessons.length + 1} />
                </div>
              </div>
              <div className="form-group">
                <label>Upload Video File (mp4, webm, mov)</label>
                <input className="form-control" type="file" accept="video/*" onChange={e => setLessonForm({ ...lessonForm, video: e.target.files[0] })} />
                <p style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>Max 500MB. Leave empty if no video yet.</p>
              </div>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Adding...' : '+ Add Lesson'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Assessments tab */}
      {tab === 'assessments' && (
        <div>
          <div className="card" style={{ marginBottom: 16 }}>
            <h4 style={{ fontWeight: 700, marginBottom: 12 }}>Existing Assessments</h4>
            {courseDetail.assessments?.length === 0 ? (
              <p style={{ color: '#94a3b8' }}>No assessments yet.</p>
            ) : courseDetail.assessments.map(a => (
              <div key={a.assessment_id} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid #f1f5f9' }}>
                <div>
                  <strong>{a.title}</strong>
                  <span className={`badge ${a.type === 'quiz' ? 'badge-blue' : 'badge-green'}`} style={{ marginLeft: 8 }}>{a.type}</span>
                </div>
                <span style={{ fontSize: 13, color: '#64748b' }}>{a.total_marks} marks</span>
              </div>
            ))}
          </div>

          <div className="card">
            <h4 style={{ fontWeight: 700, marginBottom: 14 }}>Create Assessment</h4>
            <form onSubmit={handleCreateAssessment}>
              <div className="form-row">
                <div className="form-group">
                  <label>Title *</label>
                  <input className="form-control" value={assessForm.title} onChange={e => setAssessForm({ ...assessForm, title: e.target.value })} placeholder="e.g. Week 1 Quiz" required />
                </div>
                <div className="form-group">
                  <label>Type</label>
                  <select className="form-control" value={assessForm.type} onChange={e => setAssessForm({ ...assessForm, type: e.target.value })}>
                    <option value="quiz">Quiz (Auto-graded)</option>
                    <option value="assignment">Assignment (File submission)</option>
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Instructions</label>
                  <textarea className="form-control" rows={2} value={assessForm.instructions} onChange={e => setAssessForm({ ...assessForm, instructions: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Total Marks</label>
                  <input className="form-control" type="number" value={assessForm.total_marks} onChange={e => setAssessForm({ ...assessForm, total_marks: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label>Due Date (optional)</label>
                <input className="form-control" type="datetime-local" value={assessForm.due_date} onChange={e => setAssessForm({ ...assessForm, due_date: e.target.value })} />
              </div>

              {/* Quiz questions */}
              {assessForm.type === 'quiz' && (
                <div>
                  <h5 style={{ fontWeight: 700, margin: '16px 0 10px' }}>Questions</h5>
                  {assessForm.questions.map((q, idx) => (
                    <div key={idx} className="card" style={{ background: '#f8fafc', marginBottom: 12 }}>
                      <div className="form-group">
                        <label>Q{idx + 1}. Question Text *</label>
                        <input className="form-control" value={q.question_text} onChange={e => updateQuestion(idx, 'question_text', e.target.value)} placeholder="Enter question..." />
                      </div>
                      <div className="form-row">
                        <div className="form-group">
                          <label>Option A</label>
                          <input className="form-control" value={q.option_a} onChange={e => updateQuestion(idx, 'option_a', e.target.value)} />
                        </div>
                        <div className="form-group">
                          <label>Option B</label>
                          <input className="form-control" value={q.option_b} onChange={e => updateQuestion(idx, 'option_b', e.target.value)} />
                        </div>
                      </div>
                      <div className="form-row">
                        <div className="form-group">
                          <label>Option C</label>
                          <input className="form-control" value={q.option_c} onChange={e => updateQuestion(idx, 'option_c', e.target.value)} />
                        </div>
                        <div className="form-group">
                          <label>Option D</label>
                          <input className="form-control" value={q.option_d} onChange={e => updateQuestion(idx, 'option_d', e.target.value)} />
                        </div>
                      </div>
                      <div className="form-row">
                        <div className="form-group">
                          <label>Correct Answer</label>
                          <select className="form-control" value={q.correct_option} onChange={e => updateQuestion(idx, 'correct_option', e.target.value)}>
                            <option value="A">A</option>
                            <option value="B">B</option>
                            <option value="C">C</option>
                            <option value="D">D</option>
                          </select>
                        </div>
                        <div className="form-group">
                          <label>Marks for this Q</label>
                          <input className="form-control" type="number" value={q.marks} onChange={e => updateQuestion(idx, 'marks', parseInt(e.target.value))} />
                        </div>
                      </div>
                    </div>
                  ))}
                  <button type="button" className="btn btn-secondary btn-sm" onClick={addQuestion} style={{ marginBottom: 16 }}>
                    + Add Question
                  </button>
                </div>
              )}

              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Creating...' : '✅ Create Assessment'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Grades tab */}
      {tab === 'grades' && (
        <GradesTab assessments={courseDetail.assessments || []} />
      )}
    </div>
  );
}

function GradesTab({ assessments }) {
  const [selectedAssessment, setSelectedAssessment] = useState('');
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [grades, setGrades] = useState({});
  const [msg, setMsg] = useState('');
  const [editingSubId, setEditingSubId] = useState(null);

  async function loadSubmissions(id) {
    setSelectedAssessment(id);
    setLoading(true);
    const data = await getSubmissions(id);
    setSubmissions(Array.isArray(data) ? data : []);
    setLoading(false);
  }

  async function handleGrade(subId) {
    const mark = grades[subId];
    if (mark === undefined || mark === '') return;
    await gradeSubmission(subId, parseInt(mark));
    setMsg('Grade saved!');
    setEditingSubId(null);
    loadSubmissions(selectedAssessment);
    setTimeout(() => setMsg(''), 2000);
  }

  return (
    <div>
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="form-group">
          <label>Select Assessment to View Submissions</label>
          <select className="form-control" value={selectedAssessment} onChange={e => loadSubmissions(e.target.value)}>
            <option value="">-- Select --</option>
            {assessments.map(a => <option key={a.assessment_id} value={a.assessment_id}>{a.title} ({a.type})</option>)}
          </select>
        </div>
      </div>

      {msg && <div className="alert alert-success">{msg}</div>}

      {loading && <div className="spinner">Loading submissions...</div>}

      {!loading && selectedAssessment && (
        submissions.length === 0 ? (
          <div className="card" style={{ color: '#64748b', textAlign: 'center' }}>No submissions yet.</div>
        ) : (
          <div className="card">
            <h4 style={{ fontWeight: 700, marginBottom: 14 }}>
              Submissions ({submissions.length})
            </h4>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
              <thead>
                <tr style={{ background: '#f1f5f9' }}>
                  <th style={{ padding: '10px 12px', textAlign: 'left' }}>Student</th>
                  <th style={{ padding: '10px 12px', textAlign: 'left' }}>Submitted</th>
                  <th style={{ padding: '10px 12px', textAlign: 'left' }}>File</th>
                  <th style={{ padding: '10px 12px', textAlign: 'left' }}>Marks</th>
                  <th style={{ padding: '10px 12px', textAlign: 'left' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {submissions.map(sub => {
                  const isEditing = editingSubId === sub.submission_id;
                  const isGraded = sub.marks_obtained !== null;
                  
                  return (
                    <tr key={sub.submission_id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '10px 12px' }}>{sub.username}<br /><span style={{ color: '#94a3b8', fontSize: 12 }}>{sub.email}</span></td>
                      <td style={{ padding: '10px 12px', color: '#64748b', fontSize: 13 }}>{new Date(sub.submitted_at).toLocaleString()}</td>
                      <td style={{ padding: '10px 12px' }}>
                        {sub.file_url ? (
                          <a href={`http://localhost:5000${sub.file_url}`} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">Download</a>
                        ) : '—'}
                      </td>
                      <td style={{ padding: '10px 12px' }}>
                        {isGraded && !isEditing ? (
                          <strong style={{ color: '#16a34a', fontSize: 15 }}>
                            {sub.marks_obtained} <span style={{ color: '#94a3b8', fontWeight: 'normal', fontSize: 13 }}>/ {sub.total_marks || 100}</span>
                          </strong>
                        ) : (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <input
                              className="form-control"
                              type="number"
                              style={{ width: 75, padding: '6px 8px' }}
                              placeholder="0"
                              max={sub.total_marks || 100}
                              value={grades[sub.submission_id] ?? (isGraded ? sub.marks_obtained : '')}
                              onChange={e => setGrades({ ...grades, [sub.submission_id]: e.target.value })}
                            />
                            <span style={{ color: '#94a3b8' }}>/ {sub.total_marks || 100}</span>
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '10px 12px' }}>
                        {!isGraded || isEditing ? (
                          <div style={{ display: 'flex', gap: 8 }}>
                            <button className="btn btn-success btn-sm" style={{ padding: '4px 12px' }} onClick={() => handleGrade(sub.submission_id)}>Save</button>
                            {isGraded && (
                              <button className="btn btn-secondary btn-sm" style={{ padding: '4px 12px' }} onClick={() => setEditingSubId(null)}>Cancel</button>
                            )}
                          </div>
                        ) : (
                          <button 
                            className="btn btn-secondary btn-sm" 
                            style={{ padding: '4px 10px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                            onClick={() => {
                              setEditingSubId(sub.submission_id);
                              setGrades({ ...grades, [sub.submission_id]: sub.marks_obtained });
                            }}
                          >
                            ✏️ Edit Marks
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )
      )}
    </div>
  );
}
