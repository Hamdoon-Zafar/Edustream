// src/pages/Home.js

import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getCourses, getCategories } from '../utils/api';
import { useAuth } from '../context/AuthContext';

export default function Home() {
  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    document.title = "EduStream - Premium Learning Platform";
    Promise.all([getCourses(), getCategories()]).then(([c, cat]) => {
      setCourses(Array.isArray(c) ? c.slice(0, 6) : []);
      setCategories(Array.isArray(cat) ? cat : []);
      setLoading(false);
    });
  }, []);

  return (
    <div>
      {/* Hero Section */}
      <div className="container">
        <div className="hero">
          <h1>Learn anything. Teach everything.</h1>
          <p>
            EduStream — where students learn from video courses, take quizzes, 
            submit assignments, and connect with a community.
          </p>
          <div style={{ display: 'flex', gap: 16, justifyContent: 'center' }}>
            <Link to="/courses" className="btn btn-primary">
              Browse Courses
            </Link>
            {!user && (
              <Link to="/register" className="btn btn-secondary">
                Sign Up Free
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Categories strip */}
      <div style={{ background: 'white', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)', padding: '20px 0', overflowX: 'auto' }}>
        <div style={{ display: 'flex', gap: 12, maxWidth: 1200, margin: '0 auto', padding: '0 24px' }}>
          {categories.map(cat => (
            <Link
              key={cat.category_id}
              to={`/courses?category_id=${cat.category_id}`}
              style={{ whiteSpace: 'nowrap' }}
            >
              <span className="badge badge-blue" style={{ padding: '8px 16px', fontSize: 13, borderRadius: 10 }}>
                {cat.category_name}
              </span>
            </Link>
          ))}
        </div>
      </div>

      {/* Featured courses */}
      <div className="page">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 32 }}>
          <div>
            <h2 style={{ fontSize: 28, fontWeight: 800 }}>📚 Featured Courses</h2>
            <p style={{ color: 'var(--text-muted)', marginTop: 4 }}>Hand-picked courses from our top instructors.</p>
          </div>
          <Link to="/courses" style={{ fontWeight: 600, color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: 6 }}>
            View All <span style={{ fontSize: 20 }}>→</span>
          </Link>
        </div>

        {loading ? (
          <div className="spinner">Loading courses...</div>
        ) : courses.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '60px 20px' }}>
            <p style={{ fontSize: 18 }}>No courses yet. {user?.role === 'instructor' ? 'Create your first course!' : 'Check back soon!'}</p>
          </div>
        ) : (
          <div className="card-grid">
            {courses.map(course => (
              <CourseCard key={course.course_id} course={course} />
            ))}
          </div>
        )}

        {/* Stats strip */}
        <div className="card" style={{ marginTop: 80, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', textAlign: 'center', padding: '40px 20px', gap: 0 }}>
          <div style={{ borderRight: '1px solid var(--border)' }}>
            <div style={{ fontSize: 32, fontWeight: 800, color: 'var(--primary)' }}>{courses.length}+</div>
            <div style={{ color: 'var(--text-muted)', fontSize: 14, fontWeight: 600, marginTop: 4 }}>Courses</div>
          </div>
          <div style={{ borderRight: '1px solid var(--border)' }}>
            <div style={{ fontSize: 32, fontWeight: 800, color: 'var(--success)' }}>{categories.length}</div>
            <div style={{ color: 'var(--text-muted)', fontSize: 14, fontWeight: 600, marginTop: 4 }}>Categories</div>
          </div>
          <div>
            <div style={{ fontSize: 32, fontWeight: 800, color: 'var(--warning)' }}>∞</div>
            <div style={{ color: 'var(--text-muted)', fontSize: 14, fontWeight: 600, marginTop: 4 }}>Possibilities</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function CourseCard({ course }) {
  return (
    <Link to={`/courses/${course.course_id}`} className="course-card">
      <div className="course-card-thumb" style={{ background: '#dbeafe' }}>
        {course.thumbnail_url ? (
          <img src={course.thumbnail_url} alt={course.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        ) : (
          <span style={{ fontSize: 44 }}>📘</span>
        )}
      </div>
      <div className="course-card-body">
        <div className="course-card-title">{course.title}</div>
        <div className="course-card-meta" style={{ marginTop: 4 }}>
          by {course.instructor_name} · {course.lesson_count} lessons
        </div>
        <div className="course-card-meta" style={{ marginTop: 6 }}>
          <span className="badge badge-blue">{course.category_name || 'General'}</span>
          <span style={{ marginLeft: 8 }}>👥 {course.student_count} students</span>
        </div>
      </div>
    </Link>
  );
}
