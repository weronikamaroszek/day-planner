import { lazy } from 'react'

// Loaded on demand, because the emoji picker is large and most visits never open it.
export const EmojiPicker = lazy(() => import('emoji-picker-react'))
