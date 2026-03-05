import type React from 'react'

type IconProps = {
  className?: string
}

export const SendIcon: React.FC<IconProps> = ({ className }) => (
  <svg
    viewBox="0 0 20 20"
    aria-hidden="true"
    className={className}
  >
    <path
      d="M3.172 16.828 17 10 3.172 3.172 3 9l7 1-7 1z"
      fill="currentColor"
    />
  </svg>
)

export const SunIcon: React.FC<IconProps> = ({ className }) => (
  <svg
    viewBox="0 0 20 20"
    aria-hidden="true"
    className={className}
  >
    <circle cx="10" cy="10" r="4" fill="currentColor" />
    <g stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
      <line x1="10" y1="1.5" x2="10" y2="3.5" />
      <line x1="10" y1="16.5" x2="10" y2="18.5" />
      <line x1="3.5" y1="10" x2="1.5" y2="10" />
      <line x1="18.5" y1="10" x2="16.5" y2="10" />
      <line x1="4.4" y1="4.4" x2="3" y2="3" />
      <line x1="16.6" y1="16.6" x2="15.2" y2="15.2" />
      <line x1="4.4" y1="15.6" x2="3" y2="17" />
      <line x1="16.6" y1="3.4" x2="15.2" y2="4.8" />
    </g>
  </svg>
)

export const MoonIcon: React.FC<IconProps> = ({ className }) => (
  <svg
    viewBox="0 0 20 20"
    aria-hidden="true"
    className={className}
  >
    <path
      d="M15.5 12.5A6.5 6.5 0 0 1 7.5 4.5 5 5 0 1 0 15.5 12.5Z"
      fill="currentColor"
    />
  </svg>
)

