import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { getCourse, checkEnrollment, enrollCourse, updateProgress } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import VideoPlayer from '../components/VideoPlayer';

export default function CourseDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [course, setCourse] = useState(null);
  const [enrolled, setEnrolled] = useState(false);
  const [activeLesson, setActiveLesson] = useState(null);
  const [activeTab, setActiveTab] = useState('lessons');
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    getCourse(id).then(data => {
      setCourse(data);
      if (data && data.title) {
        document.title = `${data.title} | EduStream`;
      } else {
        document.title = "Course Details | EduStream";
      }
      if (data.lessons && data.lessons.length > 0) setActiveLesson(data.lessons[0]);
      setLoading(false);
    });
    if (user) {
      checkEnrollment(id).then(data => setEnrolled(data.enrolled));
    }
  }, [id, user]);

  async function handleEnroll() {
    if (!user) { navigate('/login'); return; }
    setEnrolling(true);
    const data = await enrollCourse(id);
    if (data.message) { setEnrolled(true); setMsg('🎉 Enrolled! Start learning below.'); }
    setEnrolling(false);
  }

  const handleProgress = (percent, currentTime) => {
    if (!enrolled || !user) return;
    const isCompleted = percent >= 90;
    if (Math.floor(currentTime) % 10 === 0 || isCompleted) {
      updateProgress(activeLesson.lesson_id, { 
        watch_percent: percent.toFixed(2), 
        is_completed: isCompleted 
      });
    }
  };

  const handleVideoEnded = () => {
    if (!course?.lessons) return;
    const currentIndex = course.lessons.findIndex(l => l.lesson_id === activeLesson.lesson_id);
    if (currentIndex !== -1 && currentIndex < course.lessons.length - 1) {
      const nextLesson = course.lessons[currentIndex + 1];
      setMsg(`Great job! Starting next lesson: ${nextLesson.lesson_title}`);
      setActiveLesson(nextLesson);
      setTimeout(() => setMsg(''), 4000);
    } else {
      setMsg('🎉 You have reached the end of the course content!');
      setTimeout(() => setMsg(''), 5000);
    }
  };

  if (loading) return <div className="spinner">Loading course...</div>;
  if (!course || course.error) return <div className="page"><div className="alert alert-error">Course not found.</div></div>;

  return (
    <div className="page" style={{ maxWidth: 1200 }}>
      {/* Course Header */}
      <div className="card" style={{ marginBottom: 32, padding: 32 }}>
        <div style={{ display: 'flex', gap: 32, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ flex: 1, minWidth: 300 }}>
            <span className="badge badge-blue" style={{ marginBottom: 12 }}>{course.category_name || 'General'}</span>
            <h1 style={{ fontSize: 32, fontWeight: 800, marginBottom: 12 }}>{course.title}</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: 16, marginBottom: 16 }}>{course.description}</p>
            <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', fontSize: 14, color: 'var(--text-muted)' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>🎓 <strong>{course.instructor_name}</strong></span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>📹 {course.lessons?.length || 0} lessons</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>👥 {course.student_count || 0} students</span>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 200 }}>
            {user?.role === 'student' && !enrolled && (
              <button className="btn btn-primary" style={{ width: '100%' }} onClick={handleEnroll} disabled={enrolling}>
                {enrolling ? 'Enrolling...' : '📚 Enroll in Course'}
              </button>
            )}
            {enrolled && (
              <div className="alert alert-success" style={{ margin: 0, padding: '10px 20px', borderRadius: 12 }}>
                <span style={{ fontSize: 18 }}>✅</span> Enrolled
              </div>
            )}
            {user?.role === 'instructor' && (
              <Link to={`/dashboard/instructor`}>
                <button className="btn btn-secondary">⚙️ Manage in Studio</button>
              </Link>
            )}
          </div>
        </div>
        {msg && <div className="alert alert-success" style={{ marginTop: 24 }}>{msg}</div>}
      </div>

      {/* Main content */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 32 }}>
        {/* Left: video + tabs */}
        <div>
          {activeLesson && (
            <div style={{ marginBottom: 32 }}>
              <VideoPlayer 
                lesson={activeLesson} 
                onProgress={handleProgress}
                onEnded={handleVideoEnded}
              />
              <div style={{ marginTop: 20 }}>
                <h2 style={{ fontSize: 24, fontWeight: 800 }}>{activeLesson.lesson_title}</h2>
                {!enrolled && user?.role === 'student' && (
                  <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 8, color: 'var(--warning)', fontWeight: 600, fontSize: 14 }}>
                    ⚠️ Enroll to save your learning progress
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Tabs */}
          <div className="tabs">
            <button className={`tab-btn ${activeTab === 'lessons' ? 'active' : ''}`} onClick={() => setActiveTab('lessons')}>Lessons</button>
            <button className={`tab-btn ${activeTab === 'assessments' ? 'active' : ''}`} onClick={() => setActiveTab('assessments')}>Quizzes & Assignments</button>
            <button className={`tab-btn ${activeTab === 'community' ? 'active' : ''}`} onClick={() => setActiveTab('community')}>💬 Community</button>
          </div>

          {activeTab === 'lessons' && (
            <div>
              {course.lessons?.length === 0 ? (
                <p style={{ color: 'var(--text-muted)' }}>No lessons added yet.</p>
              ) : course.lessons.map((lesson, i) => (
                <div
                  key={lesson.lesson_id}
                  className={`lesson-item ${activeLesson?.lesson_id === lesson.lesson_id ? 'active' : ''}`}
                  onClick={() => setActiveLesson(lesson)}
                  style={{ padding: '16px', borderRadius: 12, marginBottom: 12, border: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 16, cursor: 'pointer', transition: 'var(--transition)' }}
                >
                  <div style={{ width: 32, height: 32, borderRadius: '50%', background: activeLesson?.lesson_id === lesson.lesson_id ? 'var(--primary)' : 'var(--bg-body)', color: activeLesson?.lesson_id === lesson.lesson_id ? 'white' : 'var(--text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 14 }}>
                    {i + 1}
                  </div>
                  <span style={{ flex: 1, fontWeight: 600, fontSize: 15 }}>{lesson.lesson_title}</span>
                  {lesson.duration_sec && (
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {Math.floor(lesson.duration_sec / 60)}m
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}

          {activeTab === 'assessments' && (
            <div>
              {course.assessments?.length === 0 ? (
                <p style={{ color: 'var(--text-muted)' }}>No quizzes or assignments yet.</p>
              ) : course.assessments.map(a => (
                <div key={a.assessment_id} className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, padding: 20 }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 16 }}>{a.title}</div>
                    <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 8, display: 'flex', gap: 12 }}>
                      <span className={`badge ${a.type === 'quiz' ? 'badge-blue' : 'badge-green'}`}>
                        {a.type === 'quiz' ? '📝 Quiz' : '📎 Assignment'}
                      </span>
                      {a.due_date && <span>📅 Due: {new Date(a.due_date).toLocaleDateString()}</span>}
                      <span>💯 Marks: {a.total_marks}</span>
                    </div>
                  </div>
                  {user && (
                    <Link to={`/assessment/${a.assessment_id}`}>
                      <button className="btn btn-primary btn-sm">
                        {a.type === 'quiz' ? 'Take Quiz' : 'Submit'}
                      </button>
                    </Link>
                  )}
                </div>
              ))}
            </div>
          )}

          {activeTab === 'community' && (
            <div className="card" style={{ padding: 32, textAlign: 'center' }}>
              <div style={{ fontSize: 40, marginBottom: 16 }}>💬</div>
              <h3 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>Course Community</h3>
              <p style={{ color: 'var(--text-muted)', marginBottom: 24, maxWidth: 400, margin: '0 auto 24px' }}>
                Ask questions, share ideas, and discuss with other students enrolled in this course.
              </p>
              <Link to={`/community?course_id=${id}`}>
                <button className="btn btn-primary">
                  Go to Discussion Forum
                </button>
              </Link>
            </div>
          )}
        </div>

        {/* Right: sidebar */}
        <div>
          <div className="card" style={{ position: 'sticky', top: 100, padding: 24 }}>
            <h4 style={{ fontWeight: 800, marginBottom: 20, fontSize: 16, borderBottom: '1px solid var(--border)', paddingBottom: 12 }}>📋 Course Content</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {course.lessons?.map((lesson, i) => (
                <div
                  key={lesson.lesson_id}
                  className={`sidebar-link ${activeLesson?.lesson_id === lesson.lesson_id ? 'active' : ''}`}
                  style={{ cursor: 'pointer', fontSize: 14, padding: '10px 12px', borderRadius: 8, display: 'flex', gap: 12, alignItems: 'center' }}
                  onClick={() => setActiveLesson(lesson)}
                >
                  <span style={{ fontWeight: 700, opacity: 0.5, fontSize: 12, minWidth: 20 }}>{String(i + 1).padStart(2, '0')}</span>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{lesson.lesson_title}</span>
                </div>
              ))}
            </div>
            {course.lessons?.length === 0 && <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>No lessons yet.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
