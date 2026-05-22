// src/pages/CourseList.js

import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getCourses, getCategories } from '../utils/api';

export default function CourseList() {
  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedCat = searchParams.get('category_id') || '';

  useEffect(() => {
    document.title = "Browse Courses | EduStream";
    getCategories().then(data => setCategories(Array.isArray(data) ? data : []));
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = {};
    if (selectedCat) params.category_id = selectedCat;
    if (search) params.search = search;
    getCourses(params).then(data => {
      setCourses(Array.isArray(data) ? data : []);
      setLoading(false);
    });
  }, [selectedCat, search]);

  function handleSearch(e) {
    e.preventDefault();
    // search is already reactive via state
  }

  return (
    <div className="page">
      <h1 style={{ fontSize: 26, fontWeight: 800, marginBottom: 20 }}>📚 All Courses</h1>

      {/* Filters */}
      <div className="card" style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap', marginBottom: 24 }}>
        <input
          className="form-control"
          style={{ maxWidth: 280 }}
          type="text"
          placeholder="Search courses..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <select
          className="form-control"
          style={{ maxWidth: 200 }}
          value={selectedCat}
          onChange={e => setSearchParams(e.target.value ? { category_id: e.target.value } : {})}
        >
          <option value="">All Categories</option>
          {categories.map(cat => (
            <option key={cat.category_id} value={cat.category_id}>{cat.category_name}</option>
          ))}
        </select>
        {(search || selectedCat) && (
          <button className="btn btn-secondary btn-sm" onClick={() => { setSearch(''); setSearchParams({}); }}>
            Clear Filters
          </button>
        )}
      </div>

      {loading ? (
        <div className="spinner">Loading...</div>
      ) : courses.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', color: '#64748b', padding: 40 }}>
          <p style={{ fontSize: 18 }}>No courses found.</p>
        </div>
      ) : (
        <>
          <p style={{ color: '#64748b', marginBottom: 16, fontSize: 14 }}>{courses.length} course(s) found</p>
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
                  <div className="course-card-meta" style={{ marginTop: 4 }}>
                    by {course.instructor_name} · {course.lesson_count} lessons
                  </div>
                  <div className="course-card-meta" style={{ marginTop: 6 }}>
                    <span className="badge badge-blue">{course.category_name || 'General'}</span>
                    <span style={{ marginLeft: 8 }}>👥 {course.student_count} students</span>
                  </div>
                  {course.description && (
                    <p style={{ fontSize: 12, color: '#94a3b8', marginTop: 8, lineHeight: 1.4 }}>
                      {course.description.slice(0, 80)}{course.description.length > 80 ? '...' : ''}
                    </p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
