// Snake icon component - classic snake game style
export const SnakeIcon = ({ className }: { className?: string }) => (
  <svg 
    viewBox="0 0 24 24" 
    fill="currentColor" 
    className={className}
  >
    <rect x="2" y="10" width="3" height="3" rx="0.5" />
    <rect x="5" y="10" width="3" height="3" rx="0.5" />
    <rect x="8" y="10" width="3" height="3" rx="0.5" />
    <rect x="8" y="7" width="3" height="3" rx="0.5" />
    <rect x="11" y="7" width="3" height="3" rx="0.5" />
    <rect x="14" y="7" width="3" height="3" rx="0.5" />
    <rect x="14" y="10" width="3" height="3" rx="0.5" />
    <rect x="14" y="13" width="3" height="3" rx="0.5" />
    <rect x="17" y="13" width="4" height="3" rx="0.5" />
    <circle cx="19.5" cy="14" r="0.7" fill="black" opacity="0.6" />
    <line x1="21" y1="14.5" x2="23" y2="13.5" stroke="currentColor" strokeWidth="0.5" />
    <line x1="21" y1="14.5" x2="23" y2="15.5" stroke="currentColor" strokeWidth="0.5" />
    <rect x="2" y="4" width="2" height="2" rx="0.3" opacity="0.4" />
  </svg>
);

// Chess Knight icon component
export const ChessKnightIcon = ({ className }: { className?: string }) => (
  <svg 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round"
    className={className}
  >
    <path d="M8 21h8" />
    <path d="M6 21v-2a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v2" />
    <path d="M7 17V8a5 5 0 0 1 5-5c.5 0 1 .1 1.4.3" />
    <path d="M12 3c2 0 4 2 4 5v4" />
    <path d="M16 12c1.5 0 2 1 2 2s-.5 2-2 3H8" />
    <circle cx="10" cy="8" r="1" fill="currentColor" />
  </svg>
);

// Ping Pong / Table Tennis icon component - paddle with ball
export const PingPongIcon = ({ className }: { className?: string }) => (
  <svg 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="1.5" 
    strokeLinecap="round" 
    strokeLinejoin="round"
    className={className}
  >
    <ellipse cx="10" cy="9" rx="6" ry="7" fill="currentColor" opacity="0.15" stroke="currentColor" strokeWidth="1.5" />
    <line x1="13" y1="15" x2="18" y2="21" strokeWidth="2.5" />
    <circle cx="19" cy="5" r="2.5" fill="currentColor" />
  </svg>
);
