import type React from 'react'

// Adapted from Phosphor Icons core 2.1.1 (MIT) for a rounded, three-column board at 20px.
export function WorkspaceBoardIcon({ className }: { className?: string }): React.JSX.Element {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="currentColor"
      aria-hidden
      focusable="false"
      className={className}
    >
      <path
        d="M64,32H192a32,32,0,0,1,32,32V192a32,32,0,0,1-32,32H64a32,32,0,0,1-32-32V64A32,32,0,0,1,64,32Z"
        opacity="0.2"
      />
      <path
        d="M64,32H192a32,32,0,0,1,32,32V192a32,32,0,0,1-32,32H64a32,32,0,0,1-32-32V64A32,32,0,0,1,64,32Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="16"
      />
      <path d="M72,72h8a8,8,0,0,1,8,8v64a8,8,0,0,1-8,8H72a8,8,0,0,1-8-8V80A8,8,0,0,1,72,72Zm52,0h8a8,8,0,0,1,8,8v96a8,8,0,0,1-8,8h-8a8,8,0,0,1-8-8V80A8,8,0,0,1,124,72Zm52,0h8a8,8,0,0,1,8,8v40a8,8,0,0,1-8,8h-8a8,8,0,0,1-8-8V80A8,8,0,0,1,176,72Z" />
    </svg>
  )
}
