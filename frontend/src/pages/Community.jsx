// src/pages/Community.js
// Forum: list threads, create thread, view thread + replies

import React, { useEffect, useState } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import { getThreads, createThread, getThread, replyToThread, voteThread, deleteThread, deleteReply } from '../utils/api';
import { useAuth } from '../context/AuthContext';

export default function Community() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const course_id = searchParams.get('course_id');
  const [threads, setThreads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('list'); // 'list' | 'create' | 'thread'
  const [selectedThread, setSelectedThread] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    loadThreads();
  }, [course_id]);

  useEffect(() => {
    if (view === 'list') {
      document.title = "Community Forum | EduStream";
    } else if (view === 'create') {
      document.title = "Create New Thread | EduStream";
    } else if (view === 'thread' && selectedThread) {
      document.title = `${selectedThread.title} | Community | EduStream`;
    }
  }, [view, selectedThread]);

  async function loadThreads() {
    setLoading(true);
    const data = await getThreads(course_id);
    setThreads(Array.isArray(data) ? data : []);
    setLoading(false);
  }

  async function openThread(id) {
    const data = await getThread(id);
    setSelectedThread(data);
    setView('thread');
  }

  function goBack() {
    setView('list');
    setSelectedThread(null);
    loadThreads();
  }

  return (
    <div className="page" style={{ maxWidth: 820 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 800 }}>💬 Community</h1>
          {course_id && <p style={{ color: '#64748b', fontSize: 14 }}>Showing threads for this course</p>}
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          {view !== 'list' && (
            <button className="btn btn-secondary" onClick={goBack}>← Back to Threads</button>
          )}
          {view === 'list' && user && (
            <button className="btn btn-primary" onClick={() => setView('create')}>✏️ New Thread</button>
          )}
        </div>
      </div>

      {view === 'list' && (
        <ThreadList
          threads={threads}
          loading={loading}
          onOpen={openThread}
          user={user}
          onDelete={async (id) => { await deleteThread(id); loadThreads(); }}
        />
      )}

      {view === 'create' && (
        <CreateThread
          user={user}
          course_id={course_id}
          onCreated={() => { setView('list'); loadThreads(); }}
          onCancel={() => setView('list')}
        />
      )}

      {view === 'thread' && selectedThread && (
        <ThreadView
          thread={selectedThread}
          user={user}
          onReply={async (body) => {
            await replyToThread(selectedThread.thread_id, { body });
            const updated = await getThread(selectedThread.thread_id);
            setSelectedThread(updated);
          }}
          onVote={async (type) => {
            await voteThread(selectedThread.thread_id, type);
            const updated = await getThread(selectedThread.thread_id);
            setSelectedThread(updated);
          }}
          onDeleteReply={async (replyId) => {
            await deleteReply(replyId);
            const updated = await getThread(selectedThread.thread_id);
            setSelectedThread(updated);
          }}
        />
      )}
    </div>
  );
}

function getTagStyle(type) {
  switch (type) {
    case 'question':
      return { background: '#fef2f2', color: '#dc2626', border: '1px solid #fee2e2' };
    case 'announcement':
      return { background: '#fffbeb', color: '#d97706', border: '1px solid #fef3c7' };
    case 'discussion':
    default:
      return { background: '#f0fdf4', color: '#16a34a', border: '1px solid #dcfce7' };
  }
}

function getTagEmoji(type) {
  switch (type) {
    case 'question': return '❓';
    case 'announcement': return '📢';
    case 'discussion':
    default:
      return '💬';
  }
}

function ThreadList({ threads, loading, onOpen, user, onDelete }) {
  if (loading) return <div className="spinner">Loading threads...</div>;
  if (threads.length === 0) {
    return (
      <div className="card" style={{ textAlign: 'center', color: '#64748b', padding: 40 }}>
        <p style={{ fontSize: 18 }}>No threads yet. Be the first to start a discussion! 🙌</p>
      </div>
    );
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {threads.map(t => {
        const isCourseThread = !!t.course_title;
        return (
          <div 
            key={t.thread_id} 
            className="thread-card"
            style={{
              background: isCourseThread ? '#f0f7ff' : '#ffffff',
              borderRadius: '12px',
              border: isCourseThread ? '1px solid #bfdbfe' : '1px solid #e2e8f0',
              borderLeft: isCourseThread ? '4px solid #2563eb' : '1px solid #e2e8f0',
              padding: '20px 24px',
              marginBottom: '16px',
              boxShadow: isCourseThread ? '0 4px 12px rgba(37, 99, 235, 0.06)' : '0 2px 8px rgba(0, 0, 0, 0.04)',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div style={{ flex: 1 }}>
                <div style={{ marginBottom: 6, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span 
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      fontSize: '11px',
                      fontWeight: '700',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px',
                      padding: '3px 8px',
                      borderRadius: '6px',
                      ...getTagStyle(t.tag_type)
                    }}
                  >
                    {getTagEmoji(t.tag_type)} {t.tag_type}
                  </span>
                  {t.course_title && (
                    <span 
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontSize: '11px',
                        fontWeight: '700',
                        padding: '3px 8px',
                        borderRadius: '6px',
                        background: '#e0f2fe',
                        color: '#0369a1',
                        border: '1px solid #bae6fd'
                      }}
                    >
                      📚 {t.course_title}
                    </span>
                  )}
                </div>
                <h3
                  style={{ fontWeight: 700, fontSize: 16, cursor: 'pointer', color: '#1e293b' }}
                  onClick={() => onOpen(t.thread_id)}
                >
                  {t.title}
                </h3>
                <p style={{ color: '#64748b', fontSize: 13, marginTop: 4 }}>
                  {t.body.slice(0, 120)}{t.body.length > 120 ? '...' : ''}
                </p>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 16, marginTop: 4, fontSize: 13, color: '#94a3b8', alignItems: 'center' }}>
              <span>👤 {t.username}</span>
              <span>💬 {t.reply_count} replies</span>
              <span>👍 {t.upvotes}</span>
              <span>🕐 {new Date(t.created_at).toLocaleDateString()}</span>
              {user?.user_id === t.author_id && (
                <button
                  className="btn btn-danger btn-sm"
                  style={{ marginLeft: 'auto', padding: '4px 10px', fontSize: 11 }}
                  onClick={() => onDelete(t.thread_id)}
                >
                  Delete
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function CreateThread({ user, course_id, onCreated, onCancel }) {
  const [form, setForm] = useState({ title: '', body: '', tag_type: 'discussion' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.title.trim() || !form.body.trim()) { setError('Title and body are required.'); return; }
    setLoading(true);
    const data = await createThread({ ...form, course_id: course_id || null });
    if (data.error) setError(data.error);
    else onCreated();
    setLoading(false);
  }

  return (
    <div className="card">
      <h3 style={{ fontWeight: 700, marginBottom: 16 }}>Create New Thread</h3>
      {error && <div className="alert alert-error">{error}</div>}
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Tag</label>
          <select className="form-control" value={form.tag_type} onChange={e => setForm({ ...form, tag_type: e.target.value })}>
            <option value="discussion">Discussion</option>
            <option value="question">Question</option>
            <option value="idea">Idea</option>
          </select>
        </div>
        <div className="form-group">
          <label>Title</label>
          <input className="form-control" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Thread title..." required />
        </div>
        <div className="form-group">
          <label>Body</label>
          <textarea className="form-control" rows={5} value={form.body} onChange={e => setForm({ ...form, body: e.target.value })} placeholder="Write your post..." required />
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Posting...' : 'Post Thread'}</button>
          <button type="button" className="btn btn-secondary" onClick={onCancel}>Cancel</button>
        </div>
      </form>
    </div>
  );
}

function ThreadView({ thread, user, onReply, onVote, onDeleteReply }) {
  const [replyBody, setReplyBody] = useState('');
  const [posting, setPosting] = useState(false);

  async function handleReply(e) {
    e.preventDefault();
    if (!replyBody.trim()) return;
    setPosting(true);
    await onReply(replyBody);
    setReplyBody('');
    setPosting(false);
  }

  return (
    <div style={{ background: '#ffffff', borderRadius: '16px', padding: '24px', border: '1px solid #e2e8f0', boxShadow: '0 4px 20px rgba(0, 0, 0, 0.02)', marginBottom: '24px' }}>
      {/* Thread */}
      <div 
        className="card"
        style={thread.course_title ? { borderLeft: '4px solid #2563eb', background: '#f0f7ff', border: '1px solid #bfdbfe', marginBottom: 20, padding: '20px' } : { marginBottom: 20, padding: '20px' }}
      >
        <div style={{ marginBottom: 8, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <span 
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              fontSize: '11px',
              fontWeight: '700',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              padding: '3px 8px',
              borderRadius: '6px',
              ...getTagStyle(thread.tag_type)
            }}
          >
            {getTagEmoji(thread.tag_type)} {thread.tag_type}
          </span>
          {thread.course_title && (
            <span 
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                fontSize: '11px',
                fontWeight: '700',
                padding: '3px 8px',
                borderRadius: '6px',
                background: '#e0f2fe',
                color: '#0369a1',
                border: '1px solid #bae6fd'
              }}
            >
              📚 {thread.course_title}
            </span>
          )}
        </div>
        <h2 style={{ fontWeight: 800, fontSize: 20, marginBottom: 12 }}>{thread.title}</h2>
        <p style={{ color: '#374151', lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>{thread.body}</p>
        <div style={{ marginTop: 14, display: 'flex', gap: 16, alignItems: 'center', fontSize: 13, color: '#94a3b8' }}>
          <span>👤 {thread.username}</span>
          <span>🕐 {new Date(thread.created_at).toLocaleString()}</span>
          <button className="btn btn-secondary btn-sm" onClick={() => onVote('upvote')}>👍 {thread.upvotes}</button>
          <button className="btn btn-secondary btn-sm" onClick={() => onVote('downvote')}>👎 {thread.downvotes}</button>
        </div>
      </div>

      {/* Replies */}
      <h3 style={{ fontWeight: 700, margin: '20px 0 12px', fontSize: 16 }}>
        💬 {thread.replies?.length || 0} Replies
      </h3>
      {thread.replies?.map(reply => (
        <div 
          key={reply.reply_id} 
          className={`reply-box ${reply.is_accepted ? 'reply-accepted' : ''}`}
          style={{ marginLeft: reply.parent_reply_id ? 30 : 0, borderRadius: 10, padding: '14px 16px', background: '#f8fafc', marginBottom: 12, border: '1px solid #e2e8f0' }}
        >
          {reply.is_accepted && (
            <div style={{ color: '#16a34a', fontWeight: 700, fontSize: 12, marginBottom: 6 }}>
              ✅ Accepted Answer
            </div>
          )}
          <p style={{ lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>{reply.body}</p>
          <div style={{ marginTop: 8, fontSize: 12, color: '#94a3b8', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>👤 {reply.username} · {new Date(reply.created_at).toLocaleString()}</span>
            {user?.user_id === reply.author_id && (
              <button 
                className="btn btn-danger btn-sm" 
                style={{ padding: '2px 8px', fontSize: 10 }}
                onClick={() => {
                  if (window.confirm('Delete this reply? (This will also delete any replies to it)')) {
                    onDeleteReply(reply.reply_id);
                  }
                }}
              >
                Delete
              </button>
            )}
          </div>
        </div>
      ))}
      {thread.replies?.length === 0 && (
        <p style={{ color: '#94a3b8', fontSize: 14, marginBottom: 20 }}>No replies yet. Be the first to reply!</p>
      )}

      {/* Reply form */}
      {user ? (
        <form onSubmit={handleReply} style={{ marginTop: 24, paddingTop: 20, borderTop: '1px solid #f1f5f9' }}>
          <div className="form-group">
            <label style={{ fontWeight: 600 }}>Your Reply</label>
            <textarea
              className="form-control"
              rows={4}
              value={replyBody}
              onChange={e => setReplyBody(e.target.value)}
              placeholder="Write a helpful reply..."
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={posting}>
            {posting ? 'Posting...' : '💬 Post Reply'}
          </button>
        </form>
      ) : (
        <div className="alert alert-info" style={{ marginTop: 16 }}>
          <Link to="/login">Log in</Link> to post a reply.
        </div>
      )}
    </div>
  );
}
