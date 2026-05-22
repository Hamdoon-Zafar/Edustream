// src/pages/AssessmentPage.js
// Handles both quizzes and assignment submission

import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getAssessment, submitQuiz, submitAssignment } from '../utils/api';
import { useAuth } from '../context/AuthContext';

export default function AssessmentPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [answers, setAnswers] = useState({}); // { question_id: chosen_option }
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getAssessment(id).then(d => {
      setData(d);
      if (d && d.title) {
        document.title = `${d.title} | Assessment | EduStream`;
      } else {
        document.title = "Assessment | EduStream";
      }
      setLoading(false);
    });
  }, [id]);

  async function handleQuizSubmit() {
    if (!user) { setError('You must be logged in.'); return; }
    const answerList = data.questions.map(q => ({
      question_id: q.question_id,
      chosen_option: answers[q.question_id] || null,
    }));
    setSubmitting(true);
    const res = await submitQuiz(id, answerList);
    if (res.error) setError(res.error);
    else setResult(res);
    setSubmitting(false);
    // Reload to get submission
    const updated = await getAssessment(id);
    setData(updated);
  }

  async function handleAssignmentSubmit() {
    if (!file) { setError('Please select a file to upload.'); return; }
    setSubmitting(true);
    const res = await submitAssignment(id, file);
    if (res.error) setError(res.error);
    else setResult(res);
    setSubmitting(false);
    const updated = await getAssessment(id);
    setData(updated);
  }

  if (loading) return <div className="spinner">Loading...</div>;
  if (!data || data.error) return <div className="page"><div className="alert alert-error">Assessment not found.</div></div>;

  const alreadySubmitted = !!data.submission;

  return (
    <div className="page" style={{ maxWidth: 720 }}>
      <div className="card">
        {/* Header */}
        <div style={{ marginBottom: 20 }}>
          <span className={`badge ${data.type === 'quiz' ? 'badge-blue' : 'badge-green'}`} style={{ marginBottom: 8 }}>
            {data.type === 'quiz' ? '📝 Quiz' : '📎 Assignment'}
          </span>
          <h1 style={{ fontSize: 24, fontWeight: 800 }}>{data.title}</h1>
          {data.instructions && (
            <p style={{ color: '#64748b', marginTop: 8 }}>{data.instructions}</p>
          )}
          <div style={{ display: 'flex', gap: 16, marginTop: 12, fontSize: 13, color: '#94a3b8' }}>
            <span>🏆 Total Marks: {data.total_marks}</span>
            {data.due_date && <span>📅 Due: {new Date(data.due_date).toLocaleString()}</span>}
          </div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {/* Already submitted */}
        {alreadySubmitted && !result && (
          <div className={`alert ${ (data.submission.marks_obtained / (data.total_marks || 1)) < 0.5 ? 'alert-error' : 'alert-success' }`}>
            { (data.submission.marks_obtained / (data.total_marks || 1)) < 0.5 ? '❌' : '✅' } You already submitted this.
            {data.submission.marks_obtained !== null && (
              <span> Score: <strong>{data.submission.marks_obtained} / {data.total_marks}</strong></span>
            )}
            {data.submission.marks_obtained === null && data.type === 'assignment' && (
              <span> Awaiting instructor grading.</span>
            )}
          </div>
        )}

        {/* Quiz */}
        {data.type === 'quiz' && !alreadySubmitted && (
          <div>
            {data.questions.map((q, qIdx) => (
              <div key={q.question_id} style={{ marginBottom: 24 }}>
                <p style={{ fontWeight: 700, marginBottom: 10 }}>
                  Q{qIdx + 1}. {q.question_text}
                </p>
                {['A', 'B', 'C', 'D'].map(opt => {
                  const optKey = `option_${opt.toLowerCase()}`;
                  if (!q[optKey]) return null;
                  const selected = answers[q.question_id] === opt;
                  return (
                    <div
                      key={opt}
                      className={`quiz-option ${selected ? 'selected' : ''}`}
                      onClick={() => setAnswers({ ...answers, [q.question_id]: opt })}
                    >
                      <div style={{
                        width: 28, height: 28, borderRadius: '50%',
                        border: `2px solid ${selected ? '#2563eb' : '#d1d5db'}`,
                        background: selected ? '#2563eb' : 'white',
                        color: selected ? 'white' : '#94a3b8',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontWeight: 700, fontSize: 13, flexShrink: 0
                      }}>
                        {opt}
                      </div>
                      <span>{q[optKey]}</span>
                    </div>
                  );
                })}
              </div>
            ))}
            <button
              className="btn btn-primary"
              style={{ marginTop: 10, padding: '10px 28px' }}
              onClick={handleQuizSubmit}
              disabled={submitting}
            >
              {submitting ? 'Submitting...' : '📤 Submit Quiz'}
            </button>
          </div>
        )}

        {/* Quiz result */}
        {result && data.type === 'quiz' && (
          <div className={`alert ${ (result.marks_obtained / (data.total_marks || 1)) < 0.5 ? 'alert-error' : 'alert-success' }`} style={{ marginTop: 16, fontSize: 16 }}>
            { (result.marks_obtained / (data.total_marks || 1)) < 0.5 ? '📉' : '🎉' } Quiz submitted! Your score: <strong>{result.marks_obtained} / {data.total_marks}</strong>
          </div>
        )}

        {/* Assignment */}
        {data.type === 'assignment' && !alreadySubmitted && (
          <div>
            <div className="form-group">
              <label>Upload your submission file</label>
              <input
                className="form-control"
                type="file"
                onChange={e => setFile(e.target.files[0])}
              />
              <p style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>
                Max 50MB. Any file type accepted.
              </p>
            </div>
            <button
              className="btn btn-primary"
              style={{ padding: '10px 28px' }}
              onClick={handleAssignmentSubmit}
              disabled={submitting}
            >
              {submitting ? 'Uploading...' : '📤 Submit Assignment'}
            </button>
          </div>
        )}

        {result && data.type === 'assignment' && (
          <div className="alert alert-success" style={{ marginTop: 16 }}>
            ✅ Assignment submitted successfully! Your instructor will grade it soon.
          </div>
        )}
      </div>
    </div>
  );
}
