import React from 'react';

interface UserBubbleProps {
  content: string;
  initials: string;
}

export default function UserBubble({ content, initials }: UserBubbleProps) {
  return (
    <div className="user-bubble">
      <div className="bubble-meta" style={{ justifyContent: 'flex-end' }}>
        <span style={{ fontSize: 12, color: 'var(--neutral-400)' }}>just now</span>
        <div className="avatar avatar-sm">{initials}</div>
      </div>
      <div className="bubble-text" style={{ textAlign: 'right' }}>{content}</div>
    </div>
  );
}
