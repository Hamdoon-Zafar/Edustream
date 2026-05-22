// src/pages/StudentDashboard.js

import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getEnrolledCourses } from '../utils/api';
import { useAuth } from '../context/AuthContext';

export default function StudentDashboard() {
  const { user } = useAuth();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = "Student Dashboard | EduStream";
    getEnrolledCourses().then(data => {
      setCourses(Array.isArray(data) ? data : []);
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="spinner">Loading your courses...</div>;

  return (
    <div className="page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 800 }}>📚 My Learning</h1>
          <p style={{ color: '#64748b', marginTop: 4 }}>Welcome back, {user?.username}!</p>
        </div>
        <Link to="/courses">
          <button className="btn btn-primary">+ Enroll in More Courses</button>
        </Link>
      </div>

      {courses.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 48, color: '#64748b' }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>📖</div>
          <h3 style={{ marginBottom: 8 }}>You haven't enrolled in any courses yet</h3>
          <p>Browse our catalog and start learning today!</p>
          <Link to="/courses">
            <button className="btn btn-primary" style={{ marginTop: 16 }}>Browse Courses</button>
          </Link>
        </div>
      ) : (
        <div className="card-grid">
          {courses.map(course => (
            <Link key={course.course_id} to={`/courses/${course.course_id}`} className="course-card">
              <div className="course-card-thumb" style={{ background: '#dbeafe' }}>
                {course.thumbnail_url ? (
                  <img src={course.thumbnail_url} alt={course.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <span style={{ fontSize: 44 }}>📘</span>
                )}
              </div>
              <div className="course-card-body">
                <div className="course-card-title">{course.title}</div>
                <div className="course-card-meta">by {course.instructor_name}</div>

                {/* Progress bar */}
                <div style={{ marginTop: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#64748b', marginBottom: 4 }}>
                    <span>Progress</span>
                    <span>{Math.round(course.progress_percent || 0)}%</span>
                  </div>
                  <div className="progress-bar-wrap">
                    <div className="progress-bar-fill" style={{ width: `${course.progress_percent || 0}%` }} />
                  </div>
                  <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 4 }}>
                    {course.completed_lessons || 0} / {course.total_lessons || 0} lessons completed
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
