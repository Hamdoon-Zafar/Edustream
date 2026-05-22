import React, { useRef, useEffect, useState } from 'react';

const API_BASE = 'http://localhost:5000';

export default function VideoPlayer({ lesson, onProgress, onEnded }) {
  const videoRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.load();
      setIsPlaying(false);
    }
  }, [lesson.lesson_id]);

  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    const { currentTime, duration } = videoRef.current;
    if (duration) {
      const percent = (currentTime / duration) * 100;
      onProgress(percent, currentTime);
    }
  };

  const handleEnded = () => {
    onEnded();
  };

  return (
    <div className="video-player-container" style={{ position: 'relative', borderRadius: 16, overflow: 'hidden', background: '#000', boxShadow: 'var(--shadow-lg)' }}>
      <video
        ref={videoRef}
        src={`${API_BASE}${lesson.video_url}`}
        onTimeUpdate={handleTimeUpdate}
        onEnded={handleEnded}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        controls
        controlsList="nodownload"
        onContextMenu={(e) => e.preventDefault()}
        style={{ width: '100%', display: 'block', aspectRatio: '16/9' }}
      />
      {!isPlaying && (
        <div 
          onClick={() => videoRef.current?.play()}
          style={{
            position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
            width: 80, height: 80, borderRadius: '50%', background: 'rgba(37, 99, 235, 0.8)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
            backdropFilter: 'blur(4px)', transition: 'var(--transition)', color: 'white'
          }}
        >
          <div style={{ width: 0, height: 0, borderTop: '15px solid transparent', borderBottom: '15px solid transparent', borderLeft: '25px solid white', marginLeft: 8 }} />
        </div>
      )}
    </div>
  );
}
