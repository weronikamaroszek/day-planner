import { useId } from 'react'
import type { Language } from '../i18n/language'

/**
 * Small flag drawings. Flag emojis are not used because Windows shows them
 * as two letters ("PL") instead of a flag.
 */
export function Flag({ language }: { language: Language }) {
  const id = useId()
  if (language === 'pl')
    return (
      <svg className="flag" viewBox="0 0 16 10" aria-hidden="true">
        <rect width="16" height="5" fill="#fff" />
        <rect y="5" width="16" height="5" fill="#dc143c" />
      </svg>
    )
  if (language === 'sv')
    return (
      <svg className="flag" viewBox="0 0 16 10" aria-hidden="true">
        <rect width="16" height="10" fill="#006aa7" />
        <rect x="5" width="2" height="10" fill="#fecc00" />
        <rect y="4" width="16" height="2" fill="#fecc00" />
      </svg>
    )
  // Union Jack, simplified to the usual 2:1 drawing.
  return (
    <svg className="flag" viewBox="0 0 60 30" aria-hidden="true">
      <clipPath id={`${id}-all`}>
        <path d="M0,0 v30 h60 v-30 z" />
      </clipPath>
      <clipPath id={`${id}-red`}>
        <path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z" />
      </clipPath>
      <g clipPath={`url(#${id}-all)`}>
        <path d="M0,0 v30 h60 v-30 z" fill="#012169" />
        <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" strokeWidth="6" />
        <path
          d="M0,0 L60,30 M60,0 L0,30"
          clipPath={`url(#${id}-red)`}
          stroke="#c8102e"
          strokeWidth="4"
        />
        <path d="M30,0 v30 M0,15 h60" stroke="#fff" strokeWidth="10" />
        <path d="M30,0 v30 M0,15 h60" stroke="#c8102e" strokeWidth="6" />
      </g>
    </svg>
  )
}
