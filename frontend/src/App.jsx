// src/App.js
// This is the main file that sets up all the pages and routes

import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import CourseList from './pages/CourseList';
import CourseDetail from './pages/CourseDetail';
import StudentDashboard from './pages/StudentDashboard';
import InstructorDashboard from './pages/InstructorDashboard';
import AssessmentPage from './pages/AssessmentPage';
import Community from './pages/Community';
import './index.css';

// ProtectedRoute: redirects to login if not logged in
function ProtectedRoute({ children, requiredRole }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="spinner">Loading...</div>;
  if (!user) return <Navigate to="/login" />;
  if (requiredRole && user.role !== requiredRole) return <Navigate to="/" />;
  return children;
}

function AppRoutes() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/"                       element={<Home />} />
        <Route path="/login"                  element={<Login />} />
        <Route path="/register"               element={<Register />} />
        <Route path="/courses"                element={<CourseList />} />
        <Route path="/courses/:id"            element={<CourseDetail />} />
        <Route path="/community"              element={<Community />} />
        <Route path="/assessment/:id"         element={
          <ProtectedRoute><AssessmentPage /></ProtectedRoute>
        } />
        <Route path="/dashboard/student"      element={
          <ProtectedRoute requiredRole="student"><StudentDashboard /></ProtectedRoute>
        } />
        <Route path="/dashboard/instructor"   element={
          <ProtectedRoute requiredRole="instructor"><InstructorDashboard /></ProtectedRoute>
        } />
        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
