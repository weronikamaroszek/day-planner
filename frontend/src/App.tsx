import { syncTaskEmoji, resolveTaskEmoji } from './taskEmoji.js'
import { AnchoredEmojiPopover } from './AnchoredEmojiPopover'
import { guestStorage, type PlannerStorage } from './plannerStorage.js'
import {
  lazy,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type ReactNode,
} from 'react'
import { AuthScreen, type AuthMode } from './AuthScreen'
import { ProfileDialog, csrfHeaders, type Profile } from './ProfileDialog'
import { addDays, dateKey } from './dates.js'

const EmojiPicker = lazy(() => import('emoji-picker-react'))

type View = 'today' | 'tomorrow' | 'notebook' | 'routines' | 'history'
type CheckShape = 'circle' | 'square' | 'rounded' | 'diamond'
type NotebookTask = { id: string; title: string; emoji: string; pinned: boolean }
type PlanTask = {
  id: string
  title: string
  emoji: string
  completed: boolean
  notebookTaskId?: string
}
type Store = { notebook: NotebookTask[]; plans: Record<string, PlanTask[]> }
type ComposerTarget = 'plan' | 'notebook'
type Palette = { name: string; color: string }
const STORAGE_KEY = 'day-ahead-v1'
const THEME_KEY = 'day-ahead-cool-color'
const SHAPE_KEY = 'day-ahead-check-shape'
const PAGE_EMOJI_KEY = 'day-ahead-page-emojis'
const FAVORITE_PALETTES_KEY = 'day-ahead-favorite-palettes'
const palettes: Palette[] = [
  { name: 'Lavender', color: '#a596cc' },
  { name: 'Morning sky', color: '#86aed4' },
  { name: 'Evergreen', color: '#3e6b58' },
  { name: 'Sunshine', color: '#ffc852' },
  { name: 'Midnight', color: '#2f3e5c' },
]
const DEFAULT_ACCENT = palettes[3].color

const prettyDate = (
  date: Date,
  options: Intl.DateTimeFormatOptions = { weekday: 'long', month: 'long', day: 'numeric' },
) => new Intl.DateTimeFormat('en-US', options).format(date)

function createTaskId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  // Local Wi-Fi previews use HTTP, where randomUUID is unavailable.
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}
type EmojiPage = 'today' | 'tomorrow' | 'notebook' | 'routines' | 'history'
const defaultPageEmojis: Record<EmojiPage, string> = {
  today: '🌅',
  tomorrow: '🌇',
  notebook: '📋',
  routines: '📍',
  history: '🗓️',
}

function starterStore(): Store {
  return { notebook: [], plans: {} }
}

function readStore(storage: PlannerStorage): Store {
  try {
    const saved = storage.getItem(STORAGE_KEY)
    if (saved) {
      const data = JSON.parse(saved) as {
        notebook?: Array<{ id: string; title: string; emoji?: string; pinned?: boolean }>
        inbox?: Array<{ id: string; title: string; emoji?: string; pinned?: boolean }>
        plans?: Record<
          string,
          Array<{
            id: string
            title: string
            emoji?: string
            completed?: boolean
            notebookTaskId?: string
          }>
        >
      }
      const notebook = (data.notebook ?? data.inbox ?? []).map((task) => ({
        id: task.id,
        title: task.title,
        emoji: task.emoji ?? '',
        pinned: Boolean(task.pinned),
      }))
      const plans = Object.fromEntries(
        Object.entries(data.plans ?? {}).map(([key, tasks]) => [
          key,
          tasks.map((task) => ({
            id: task.id,
            title: task.title,
            emoji: task.emoji ?? '',
            completed: Boolean(task.completed),
            ...(task.notebookTaskId ? { notebookTaskId: task.notebookTaskId } : {}),
          })),
        ]),
      )
      return { notebook, plans }
    }
  } catch {
    /* Start fresh if local browser storage is unavailable. */
  }
  return starterStore()
}

const navItems: { id: View; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'tomorrow', label: 'Tomorrow' },
  { id: 'notebook', label: 'All tasks' },
  { id: 'routines', label: 'Pinned' },
  { id: 'history', label: 'History' },
]

function App({
  storage = guestStorage,
  isGuest = true,
  onSessionChanged,
  beforeSignOut,
}: {
  storage?: PlannerStorage
  isGuest?: boolean
  onSessionChanged?: () => void
  beforeSignOut?: () => Promise<boolean>
}) {
  const guestStorage = storage
  const [view, setView] = useState<View>('today')
  const [mobileTextSize, setMobileTextSize] = useState<'small' | 'medium' | 'large'>(() => {
    try {
      const saved = storage.getItem('day-ahead-mobile-text-size')
      return saved === 'small' || saved === 'medium' ? saved : 'large'
    } catch {
      return 'large'
    }
  })
  useEffect(() => {
    storage.setItem('day-ahead-mobile-text-size', mobileTextSize)
  }, [storage, mobileTextSize])
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [store, setStore] = useState<Store>(() => readStore(storage))
  const [composerTarget, setComposerTarget] = useState<ComposerTarget | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [newTask, setNewTask] = useState('')
  const [defaultTaskEmoji, setDefaultTaskEmoji] = useState(() => {
    try {
      return guestStorage.getItem('day-ahead-default-task-emoji') || '🌱'
    } catch {
      return '🌱'
    }
  })
  useEffect(() => {
    guestStorage.setItem('day-ahead-default-task-emoji', defaultTaskEmoji)
  }, [defaultTaskEmoji])
  const [newEmoji, setNewEmoji] = useState(defaultTaskEmoji)
  const [pinOnSave, setPinOnSave] = useState(false)
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
  const [showColorPicker, setShowColorPicker] = useState(false)
  // Show help once per browser on first use; it stays available under About & help.
  const [showHelp, setShowHelp] = useState(() => {
    try {
      return window.localStorage.getItem(HELP_SEEN_KEY) === null
    } catch {
      return false
    }
  })
  const [authMode, setAuthMode] = useState<AuthMode | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [accountMenu, setAccountMenu] = useState(false)
  useEffect(() => {
    if (!accountMenu) return
    const closeOutside = (event: PointerEvent) => {
      const target = event.target
      if (
        !(target instanceof Element) ||
        !target.closest('.desktop-account-control, .mobile-drawer-sign-in, .mobile-account-menu')
      ) {
        setAccountMenu(false)
      }
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAccountMenu(false)
    }
    document.addEventListener('pointerdown', closeOutside, true)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside, true)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [accountMenu])
  const [showProfile, setShowProfile] = useState(false)
  const [accountError, setAccountError] = useState('')
  async function refreshProfile() {
    try {
      const response = await fetch('/api/profile', { credentials: 'same-origin' })
      if (response.ok) setProfile((await response.json()) as Profile)
      else setProfile(null)
    } catch {
      setProfile(null)
    }
  }
  useEffect(() => {
    void refreshProfile()
  }, [])
  async function signOut() {
    try {
      if (beforeSignOut && !(await beforeSignOut())) {
        setAccountError(
          'Your changes are not saved yet. Please resolve the save error before signing out.',
        )
        return
      }
      const response = await fetch('/api/logout', {
        method: 'POST',
        credentials: 'same-origin',
        headers: await csrfHeaders(),
      })
      if (!response.ok) throw new Error('logout failed')
      setProfile(null)
      setAccountMenu(false)
      setMobileMenuOpen(false)
      setAccountError('')
      onSessionChanged?.()
    } catch {
      setAccountError('Could not sign out. Please try again.')
    }
  }
  function openAccount(fromMobile = false) {
    if (!fromMobile || !profile) setMobileMenuOpen(false)
    setShowColorPicker(false)
    setEmojiPickerFor(null)
    if (profile) setAccountMenu((open) => !open)
    else setAuthMode('login')
  }
  const [showNotebookPicker, setShowNotebookPicker] = useState(false)
  const [showCompleted, setShowCompleted] = useState(true)
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null)
  const [accent, setAccent] = useState(() => {
    try {
      return guestStorage.getItem(THEME_KEY) ?? DEFAULT_ACCENT
    } catch {
      return DEFAULT_ACCENT
    }
  })
  // Until a colour is chosen in Personalize, the background stays neutral cream.
  const [colorChosen, setColorChosen] = useState(() => {
    try {
      return guestStorage.getItem(THEME_KEY) !== null
    } catch {
      return false
    }
  })
  const chooseAccent = (color: string) => {
    setAccent(color)
    setColorChosen(true)
  }
  const [favoritePalettes, setFavoritePalettes] = useState<Palette[]>(() => {
    try {
      const saved = JSON.parse(guestStorage.getItem(FAVORITE_PALETTES_KEY) ?? '[]') as Palette[]
      return Array.isArray(saved)
        ? saved.filter(
            (item) => typeof item?.name === 'string' && /^#[0-9a-f]{6}$/i.test(item.color),
          )
        : []
    } catch {
      return []
    }
  })
  const [hiddenPaletteNames, setHiddenPaletteNames] = useState<string[]>(() => {
    try {
      const saved: unknown = JSON.parse(guestStorage.getItem('day-ahead-hidden-palettes') ?? '[]')
      return Array.isArray(saved)
        ? saved.filter((name): name is string => typeof name === 'string')
        : []
    } catch {
      return []
    }
  })
  useEffect(() => {
    guestStorage.setItem('day-ahead-hidden-palettes', JSON.stringify(hiddenPaletteNames))
  }, [hiddenPaletteNames])
  const [favoriteColorName, setFavoriteColorName] = useState('')
  const [pageEmojis, setPageEmojis] = useState<Record<EmojiPage, string>>(() => {
    try {
      return { ...defaultPageEmojis, ...JSON.parse(guestStorage.getItem(PAGE_EMOJI_KEY) ?? '{}') }
    } catch {
      return defaultPageEmojis
    }
  })
  const [emojiPickerFor, setEmojiPickerFor] = useState<EmojiPage | null>(null)
  const [checkShape, setCheckShape] = useState<CheckShape>(() => {
    try {
      const saved = guestStorage.getItem(SHAPE_KEY)
      return saved === 'square' || saved === 'rounded' || saved === 'diamond' ? saved : 'circle'
    } catch {
      return 'circle'
    }
  })
  const [toast, setToast] = useState('')
  const [historyDate, setHistoryDate] = useState<string | null>(null)
  const [today, setToday] = useState(() => new Date())
  const [historyMonth, setHistoryMonth] = useState(() => dateKey(new Date()).slice(0, 7))

  useEffect(() => {
    if (!mobileMenuOpen) return
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileMenuOpen(false)
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', closeOnEscape)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', closeOnEscape)
    }
  }, [mobileMenuOpen])

  const todayKey = dateKey(today)
  const tomorrow = addDays(today, 1)
  const tomorrowKey = dateKey(tomorrow)
  const activeKey = view === 'tomorrow' ? tomorrowKey : todayKey
  const planTasks = store.plans[activeKey] ?? []
  const pinnedIds = new Set(store.notebook.filter((task) => task.pinned).map((task) => task.id))
  const isDailyTask = (task: PlanTask) =>
    Boolean(task.notebookTaskId && pinnedIds.has(task.notebookTaskId))
  const pinnedFirst = (a: PlanTask, b: PlanTask) => Number(isDailyTask(b)) - Number(isDailyTask(a))
  const openPlanTasks = planTasks.filter((task) => !task.completed).sort(pinnedFirst)
  const completedPlanTasks = planTasks.filter((task) => task.completed).sort(pinnedFirst)
  const completed = planTasks.filter((task) => task.completed).length
  const historyItems = useMemo(
    () =>
      Object.keys(store.plans)
        .filter(
          (key) =>
            store.plans[key].length > 0 &&
            (key < todayKey ||
              (key === todayKey && store.plans[key].some((task) => task.completed))),
        )
        .sort((a, b) => b.localeCompare(a)),
    [store.plans, todayKey],
  )
  const selectedHistoryKey = historyDate ?? historyItems.find((key) => key.startsWith(historyMonth))
  const selectedHistoryTasks = selectedHistoryKey ? (store.plans[selectedHistoryKey] ?? []) : []
  const pinnedTasks = store.notebook.filter((task) => task.pinned)
  const tomorrowTasks = store.plans[tomorrowKey] ?? []
  const unplannedNotebook = store.notebook.filter(
    (template) =>
      !template.pinned && !tomorrowTasks.some((task) => task.notebookTaskId === template.id),
  )

  useEffect(() => {
    guestStorage.setItem(STORAGE_KEY, JSON.stringify(store))
  }, [store])
  useEffect(() => {
    if (colorChosen) guestStorage.setItem(THEME_KEY, accent)
  }, [accent, colorChosen])
  useEffect(() => {
    guestStorage.setItem(FAVORITE_PALETTES_KEY, JSON.stringify(favoritePalettes))
  }, [favoritePalettes])
  useEffect(() => {
    guestStorage.setItem(PAGE_EMOJI_KEY, JSON.stringify(pageEmojis))
  }, [pageEmojis])
  useEffect(() => {
    guestStorage.setItem(SHAPE_KEY, checkShape)
  }, [checkShape])
  useEffect(() => {
    const now = new Date()
    const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
    const timeout = window.setTimeout(
      () => setToday(new Date()),
      nextMidnight.getTime() - now.getTime() + 50,
    )
    const refreshDate = () => {
      if (document.visibilityState === 'visible') setToday(new Date())
    }
    document.addEventListener('visibilitychange', refreshDate)
    window.addEventListener('focus', refreshDate)
    return () => {
      window.clearTimeout(timeout)
      document.removeEventListener('visibilitychange', refreshDate)
      window.removeEventListener('focus', refreshDate)
    }
  }, [todayKey])
  useEffect(() => {
    setStore((current) => {
      let changed = false
      const plans = { ...current.plans }
      for (const key of [todayKey, tomorrowKey]) {
        const items = plans[key] ?? []
        const alreadyPlanned = new Set(items.map((task) => task.notebookTaskId).filter(Boolean))
        const additions = current.notebook
          .filter((task) => task.pinned && !alreadyPlanned.has(task.id))
          .map((task) => ({
            id: createTaskId(),
            title: task.title,
            emoji: task.emoji,
            completed: false,
            notebookTaskId: task.id,
          }))
        if (additions.length) {
          plans[key] = [...items, ...additions]
          changed = true
        }
      }
      return changed ? { ...current, plans } : current
    })
  }, [todayKey, tomorrowKey, store.notebook])
  useEffect(() => {
    if (!toast) return
    const timeout = window.setTimeout(() => setToast(''), 2600)
    return () => window.clearTimeout(timeout)
  }, [toast])

  function updatePlan(key: string, update: (items: PlanTask[]) => PlanTask[]) {
    setStore((current) => ({
      ...current,
      plans: { ...current.plans, [key]: update(current.plans[key] ?? []) },
    }))
  }
  function openComposer(target: ComposerTarget, task?: NotebookTask | PlanTask) {
    setComposerTarget(target)
    setEditingId(task?.id ?? null)
    setNewTask(task?.title ?? '')
    setNewEmoji(task?.emoji ?? '')
    setPinOnSave(
      target === 'notebook' && 'pinned' in (task ?? {})
        ? Boolean((task as NotebookTask).pinned)
        : false,
    )
    setShowEmojiPicker(false)
  }
  function closeComposer() {
    setComposerTarget(null)
    setEditingId(null)
    setNewTask('')
    setNewEmoji('')
    setPinOnSave(false)
    setShowEmojiPicker(false)
  }
  function saveTask(event: FormEvent) {
    event.preventDefault()
    const title = newTask.trim()
    if (!title || !composerTarget) return
    if (composerTarget === 'notebook') {
      if (editingId) {
        const id = editingId
        setStore((current) => ({
          ...current,
          notebook: current.notebook.map((task) =>
            task.id === id ? { ...task, title, emoji: newEmoji, pinned: pinOnSave } : task,
          ),
          plans: {
            ...current.plans,
            [tomorrowKey]: (current.plans[tomorrowKey] ?? []).map((task) =>
              task.notebookTaskId === id && !task.completed
                ? { ...task, title, emoji: newEmoji }
                : task,
            ),
          },
        }))
        setStore((current) => syncTaskEmoji(current, id, newEmoji, todayKey))
      } else {
        const item = { id: createTaskId(), title, emoji: newEmoji, pinned: pinOnSave }
        setStore((current) => ({ ...current, notebook: [item, ...current.notebook] }))
      }
      setToast(
        editingId
          ? 'Notebook item updated'
          : pinOnSave
            ? 'Saved and pinned for tomorrow'
            : 'Saved to your notebook',
      )
    } else if (editingId) {
      setStore((current) => {
        const items = current.plans[activeKey] ?? []
        const editedTask = items.find((task) => task.id === editingId)
        const updated = {
          ...current,
          plans: {
            ...current.plans,
            [activeKey]: items.map((task) =>
              task.id === editingId ? { ...task, title, emoji: newEmoji } : task,
            ),
          },
        }
        return syncTaskEmoji(updated, editedTask?.notebookTaskId, newEmoji, todayKey)
      })
      setToast('Plan updated')
    } else {
      updatePlan(activeKey, (items) => [
        ...items,
        { id: createTaskId(), title, emoji: newEmoji, completed: false },
      ])
      setToast(view === 'tomorrow' ? 'Added to tomorrow’s plan' : 'Added to today’s plan')
    }
    closeComposer()
  }
  function addNotebookTask(template: NotebookTask, targetKey = tomorrowKey) {
    const targetTasks = store.plans[targetKey] ?? []
    if (targetTasks.some((task) => task.notebookTaskId === template.id)) {
      setToast('Already in this plan')
      return
    }
    const newPlanTask: PlanTask = {
      id: createTaskId(),
      title: template.title,
      emoji: template.emoji,
      completed: false,
      ...(template.pinned ? { notebookTaskId: template.id } : {}),
    }
    setStore((current) => ({
      ...current,
      notebook: template.pinned
        ? current.notebook
        : current.notebook.filter((task) => task.id !== template.id),
      plans: { ...current.plans, [targetKey]: [...(current.plans[targetKey] ?? []), newPlanTask] },
    }))
    const targetName = targetKey === todayKey ? 'today' : 'tomorrow'
    setToast(
      template.pinned ? `Routine added to ${targetName}’s plan` : `Moved to ${targetName}’s plan`,
    )
  }
  function togglePinned(task: NotebookTask) {
    const nextPinned = !task.pinned
    setStore((current) => ({
      ...current,
      notebook: current.notebook.map((item) =>
        item.id === task.id ? { ...item, pinned: nextPinned } : item,
      ),
    }))
    setToast(nextPinned ? 'Pinned for each new day' : 'Unpinned from future plans')
  }
  function togglePlanPin(task: PlanTask) {
    const linkedTask = task.notebookTaskId
      ? store.notebook.find((item) => item.id === task.notebookTaskId)
      : undefined
    if (linkedTask?.pinned) {
      togglePinned(linkedTask)
      return
    }
    const routine: NotebookTask = {
      ...(linkedTask ?? { id: createTaskId() }),
      title: task.title,
      emoji: task.emoji,
      pinned: true,
    }
    setStore((current) => {
      const notebook = current.notebook.some((item) => item.id === routine.id)
        ? current.notebook.map((item) => (item.id === routine.id ? routine : item))
        : [routine, ...current.notebook]
      const plans = { ...current.plans }
      for (const key of [todayKey, tomorrowKey]) {
        const items = [...(plans[key] ?? [])]
        const linkedIndex = items.findIndex((item) => item.notebookTaskId === routine.id)
        if (linkedIndex >= 0) continue
        const matchingIndex = items.findIndex(
          (item) =>
            item.title.trim().toLowerCase() === task.title.trim().toLowerCase() &&
            item.emoji === task.emoji,
        )
        if (matchingIndex >= 0) {
          items[matchingIndex] = { ...items[matchingIndex], notebookTaskId: routine.id }
        } else {
          items.push({ ...task, id: createTaskId(), completed: false, notebookTaskId: routine.id })
        }
        plans[key] = items
      }
      return { ...current, notebook, plans }
    })
    setToast('Pinned for Today and every new day')
  }
  function removeNotebookTask(task: NotebookTask) {
    setStore((current) => ({
      ...current,
      notebook: current.notebook.filter((item) => item.id !== task.id),
      plans: {
        ...current.plans,
        [tomorrowKey]: (current.plans[tomorrowKey] ?? []).filter(
          (item) => item.notebookTaskId !== task.id,
        ),
      },
    }))
    setToast('Removed from your notebook')
  }
  function renameNotebookTask(taskId: string, title: string) {
    setStore((current) => ({
      ...current,
      notebook: current.notebook.map((item) => (item.id === taskId ? { ...item, title } : item)),
    }))
  }
  function reorderTask(sourceId: string, targetId: string, key: string) {
    updatePlan(key, (items) => {
      const sourceIndex = items.findIndex((task) => task.id === sourceId)
      const targetIndex = items.findIndex((task) => task.id === targetId)
      if (sourceIndex < 0 || targetIndex < 0 || sourceIndex === targetIndex) return items
      if (
        isDailyTask(items[sourceIndex]) !== isDailyTask(items[targetIndex]) ||
        items[sourceIndex].completed !== items[targetIndex].completed
      )
        return items
      const next = [...items]
      const [moved] = next.splice(sourceIndex, 1)
      next.splice(targetIndex, 0, moved)
      return next
    })
  }
  function reorderNotebook(sourceId: string, targetId: string) {
    setStore((current) => {
      const source = current.notebook.find((task) => task.id === sourceId)
      const target = current.notebook.find((task) => task.id === targetId)
      if (!source || !target || source.pinned !== target.pinned || sourceId === targetId)
        return current
      const next = [...current.notebook]
      const sourceIndex = next.findIndex((task) => task.id === sourceId)
      const targetIndex = next.findIndex((task) => task.id === targetId)
      const [moved] = next.splice(sourceIndex, 1)
      next.splice(targetIndex, 0, moved)
      return { ...current, notebook: next }
    })
  }
  function quickAdd(title: string) {
    const text = title.trim()
    if (!text) return
    if (view === 'notebook' || view === 'routines') {
      setStore((current) => ({
        ...current,
        notebook: [
          { id: createTaskId(), title: text, emoji: '', pinned: view === 'routines' },
          ...current.notebook,
        ],
      }))
      setToast(view === 'routines' ? 'Added to pinned routines' : 'Saved to your list')
    } else {
      updatePlan(activeKey, (items) => [
        ...items,
        { id: createTaskId(), title: text, emoji: '', completed: false },
      ])
      setToast(view === 'tomorrow' ? 'Added to tomorrow’s plan' : 'Added to today’s plan')
    }
  }
  function saveFavoriteColor() {
    const name = favoriteColorName.trim()
    if (!name) return
    if (
      favoritePalettes.some(
        (palette) => palette.name.toLocaleLowerCase() === name.toLocaleLowerCase(),
      )
    ) {
      setToast('A favorite color already uses that name')
      return
    }
    setFavoritePalettes((current) => [...current, { name, color: accent }])
    setFavoriteColorName('')
    setToast(`${name} added to your color palette`)
  }
  function addHistoryTaskToAllTasks(task: PlanTask, historyKey: string) {
    const alreadyInAllTasks = store.notebook.some(
      (item) => item.title.trim().toLocaleLowerCase() === task.title.trim().toLocaleLowerCase(),
    )
    const notebookTask: NotebookTask = {
      id: createTaskId(),
      title: task.title,
      emoji: task.emoji,
      pinned: false,
    }
    setStore((current) => {
      const plans = { ...current.plans }
      const remaining = (plans[historyKey] ?? []).filter((item) => item.id !== task.id)
      if (remaining.length) plans[historyKey] = remaining
      else delete plans[historyKey]
      return {
        ...current,
        notebook: alreadyInAllTasks ? current.notebook : [notebookTask, ...current.notebook],
        plans,
      }
    })
    setToast(alreadyInAllTasks ? 'Moved to All tasks' : 'Added to All tasks')
  }

  const pageTitle =
    view === 'today'
      ? 'Today’s plan'
      : view === 'tomorrow'
        ? 'Tomorrow’s plan'
        : view === 'notebook'
          ? 'All tasks'
          : view === 'routines'
            ? 'Pinned'
            : 'History'
  const emojiPage: EmojiPage = view
  const subtitle =
    view === 'today'
      ? 'You made this plan yesterday.'
      : view === 'tomorrow'
        ? 'Start each day with a plan.'
        : view === 'notebook'
          ? 'Capture it now. Find time for it later.'
          : view === 'routines'
            ? 'Habits that stay with you.'
            : 'Completed tasks and plans from previous days.'
  const channels = [1, 3, 5]
    .map((start) => parseInt(accent.slice(start, start + 2), 16) / 255)
    .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4))
  const accentInk =
    channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722 > 0.179
      ? '#17211c'
      : '#ffffff'
  const shellStyle = {
    '--accent': accent,
    '--accent-ink': accentInk,
    '--check-radius':
      checkShape === 'circle'
        ? '50%'
        : checkShape === 'square'
          ? '1px'
          : checkShape === 'rounded'
            ? '5px'
            : '2px',
  } as CSSProperties

  return (
    <div
      className={'app-shell' + (authMode ? ' showing-auth' : '')}
      style={shellStyle}
      data-background={colorChosen ? 'accent' : 'neutral'}
      data-check-shape={checkShape}
      data-mobile-text-size={mobileTextSize}
    >
      <header className="topbar">
        <button
          className="mobile-menu-toggle"
          type="button"
          aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={mobileMenuOpen}
          aria-controls="main-navigation"
          onClick={() => setMobileMenuOpen((open) => !open)}
        >
          <span />
          <span />
          <span />
        </button>
        <a
          className="brand"
          href="#today"
          aria-label="Day Ahead"
          onClick={(event) => {
            event.preventDefault()
            setAuthMode(null)
            setView('today')
          }}
        >
          <BrandMark />
        </a>
        <nav
          className={'main-nav ' + (mobileMenuOpen ? 'mobile-menu-open' : '')}
          id="main-navigation"
          aria-label="Main navigation"
        >
          <div className="mobile-drawer-heading">
            <div className="drawer-date">
              <span aria-hidden="true">☼</span>
              {prettyDate(today, { weekday: 'short', month: 'short', day: 'numeric' })}
            </div>
            <button type="button" aria-label="Close menu" onClick={() => setMobileMenuOpen(false)}>
              ×
            </button>
          </div>
          <div className="topbar-tools">
            <button
              type="button"
              className="help-button"
              aria-haspopup="dialog"
              onClick={() => {
                setShowHelp(true)
                setShowColorPicker(false)
                setEmojiPickerFor(null)
                setMobileMenuOpen(false)
              }}
            >
              <span aria-hidden="true">💡</span> About &amp; help
            </button>
            <div className="desktop-account-control">
              <button
                type="button"
                className="sign-in-button"
                aria-expanded={profile ? accountMenu : undefined}
                onClick={() => openAccount()}
              >
                <span aria-hidden="true">{profile?.avatar ?? '👋'}</span>{' '}
                {profile ? `Hello${profile.name ? ', ' + profile.name : '!'} ▾` : 'Sign in'}
              </button>
              {accountMenu && profile && (
                <div
                  className="account-menu desktop-account-menu"
                  role="group"
                  aria-label="Account"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenu(false)
                      setShowProfile(true)
                    }}
                  >
                    Profile
                  </button>
                  <button type="button" onClick={() => void signOut()}>
                    Sign out
                  </button>
                  {accountError && <p role="alert">{accountError}</p>}
                </div>
              )}
            </div>
            <div className="color-control">
              <button
                className="color-button"
                aria-expanded={showColorPicker}
                aria-label="Personalize colors and checkboxes"
                onClick={() => {
                  setMobileMenuOpen(false)
                  setShowColorPicker(true)
                }}
              >
                <span className="color-button-dot" style={{ background: accent }} />
                Personalize
              </button>
            </div>
            <div className="date-pill">
              <span>☼</span>
              {prettyDate(today, { weekday: 'short', month: 'short', day: 'numeric' })}
            </div>
          </div>
          <div className="nav-links">
            {navItems.map((item) => (
              <button
                key={item.id}
                className={'nav-item ' + (view === item.id ? 'active' : '')}
                onClick={() => {
                  setAuthMode(null)
                  setView(item.id)
                  setHistoryDate(null)
                  setShowNotebookPicker(false)
                  setShowCompleted(true)
                  setMobileMenuOpen(false)
                }}
              >
                <span className="nav-emoji" aria-hidden="true">
                  {pageEmojis[item.id]}
                </span>
                <span>{item.label}</span>
                {(item.id === 'today' || item.id === 'tomorrow') && (
                  <span className="nav-count">
                    {
                      (store.plans[item.id === 'today' ? todayKey : tomorrowKey] ?? []).filter(
                        (task) => !task.completed,
                      ).length
                    }
                  </span>
                )}
                {item.id === 'notebook' && unplannedNotebook.length > 0 && (
                  <span className="nav-count">{unplannedNotebook.length}</span>
                )}
                {item.id === 'routines' && pinnedTasks.length > 0 && (
                  <span className="nav-count">{pinnedTasks.length}</span>
                )}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="sign-in-button mobile-drawer-sign-in"
            aria-expanded={profile ? accountMenu : undefined}
            onClick={() => openAccount(true)}
          >
            <span aria-hidden="true">{profile?.avatar ?? '👋'}</span>{' '}
            {profile ? `Hello${profile.name ? ', ' + profile.name : '!'} ▾` : 'Sign in'}
          </button>
          {accountMenu && profile && (
            <div className="mobile-account-menu" role="group" aria-label="Account">
              <button
                type="button"
                onClick={() => {
                  setAccountMenu(false)
                  setMobileMenuOpen(false)
                  setShowProfile(true)
                }}
              >
                Profile
              </button>
              <button type="button" onClick={() => void signOut()}>
                Sign out
              </button>
              {accountError && <p role="alert">{accountError}</p>}
            </div>
          )}
          <button
            type="button"
            className="help-button mobile-drawer-help"
            aria-haspopup="dialog"
            onClick={() => {
              setShowHelp(true)
              setShowColorPicker(false)
              setEmojiPickerFor(null)
              setMobileMenuOpen(false)
            }}
          >
            <span aria-hidden="true">💡</span> About &amp; help
          </button>
        </nav>
      </header>
      {mobileMenuOpen && (
        <button
          className="mobile-menu-backdrop"
          type="button"
          aria-label="Close menu"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {showProfile && profile && (
        <ProfileDialog
          profile={profile}
          onClose={() => setShowProfile(false)}
          onSaved={setProfile}
        />
      )}
      {authMode ? (
        <AuthScreen
          key={authMode}
          mode={authMode}
          onModeChange={setAuthMode}
          onBack={() => setAuthMode(null)}
          onSignedIn={() => {
            setAuthMode(null)
            setView('today')
            onSessionChanged?.()
            void refreshProfile()
          }}
        />
      ) : (
        <main className="page-content">
          <section className="page-heading">
            <div className="page-title-group">
              {emojiPage && (
                <div className="page-emoji-control">
                  <button
                    className="page-emoji-trigger"
                    aria-label="Choose a page emoji"
                    title="Choose a page emoji"
                    aria-expanded={emojiPickerFor === emojiPage}
                    onClick={() =>
                      setEmojiPickerFor((current) => (current === emojiPage ? null : emojiPage))
                    }
                  >
                    {pageEmojis[emojiPage]}
                  </button>
                  {emojiPickerFor === emojiPage && (
                    <AnchoredEmojiPopover onClose={() => setEmojiPickerFor(null)}>
                      <div className="emoji-picker-heading">
                        <span>Choose an emoji</span>
                        <button
                          type="button"
                          autoFocus
                          className="emoji-picker-close"
                          aria-label="Close emoji picker"
                          onClick={() => setEmojiPickerFor(null)}
                        >
                          ×
                        </button>
                      </div>
                      <Suspense fallback={<div className="emoji-loading">Loading emojis…</div>}>
                        <EmojiPicker
                          skinTonesDisabled
                          onEmojiClick={(data) => {
                            setPageEmojis((current) => ({ ...current, [emojiPage]: data.emoji }))
                            setEmojiPickerFor(null)
                          }}
                          width="100%"
                          height={360}
                          autoFocusSearch={false}
                          previewConfig={{ showPreview: false }}
                        />
                      </Suspense>
                    </AnchoredEmojiPopover>
                  )}
                </div>
              )}
              <div>
                <h1>{pageTitle}</h1>
                <p>{subtitle}</p>
              </div>
            </div>
          </section>

          {view === 'history' ? (
            <section className="history-layout">
              <HistoryCalendar
                month={historyMonth}
                planDates={historyItems}
                selectedDate={selectedHistoryKey}
                todayKey={todayKey}
                onMonthChange={(month) => {
                  setHistoryMonth(month)
                  setHistoryDate(null)
                  setShowCompleted(true)
                }}
                onSelect={(key) => {
                  setHistoryDate(key)
                  setShowCompleted(true)
                }}
              />
              <div className="history-detail">
                <div className="section-title-row">
                  <h2>
                    {selectedHistoryKey
                      ? prettyDate(new Date(selectedHistoryKey + 'T12:00:00'), {
                          weekday: 'long',
                          month: 'long',
                          day: 'numeric',
                        })
                      : 'No saved plans this month'}
                  </h2>
                </div>
                <div className="task-scroll" role="region" aria-label="Past tasks" tabIndex={0}>
                  {selectedHistoryTasks.length ? (
                    <>
                      {selectedHistoryTasks.some((task) => !task.completed) && (
                        <div className="task-list">
                          {selectedHistoryTasks
                            .filter((task) => !task.completed)
                            .map((task) => (
                              <TaskRow
                                defaultEmoji={defaultTaskEmoji}
                                key={task.id}
                                task={task}
                                history
                                onRestore={() =>
                                  selectedHistoryKey &&
                                  addHistoryTaskToAllTasks(task, selectedHistoryKey)
                                }
                              />
                            ))}
                        </div>
                      )}
                      {selectedHistoryTasks.some((task) => task.completed) && (
                        <CompletedGroup
                          tasks={selectedHistoryTasks.filter((task) => task.completed)}
                          open={showCompleted}
                          onToggle={() => setShowCompleted((value) => !value)}
                          renderTask={(task) => (
                            <TaskRow
                              defaultEmoji={defaultTaskEmoji}
                              key={task.id}
                              task={task}
                              history
                              onRestore={() =>
                                selectedHistoryKey &&
                                addHistoryTaskToAllTasks(task, selectedHistoryKey)
                              }
                            />
                          )}
                        />
                      )}
                    </>
                  ) : (
                    <EmptyState
                      title="No plan selected"
                      body="Choose a highlighted day to see its tasks."
                    />
                  )}
                </div>
              </div>
            </section>
          ) : view === 'routines' ? (
            <>
              <section className="list-section routine-section">
                <div className="section-title-row">
                  <div>
                    <h2>Daily routines</h2>
                  </div>
                  <span className="task-total">{pinnedTasks.length}</span>
                </div>
                <div className="task-scroll" role="region" aria-label="Tasks" tabIndex={0}>
                  {pinnedTasks.length ? (
                    <div className="task-list">
                      {pinnedTasks.map((task) => (
                        <NotebookRow
                          defaultEmoji={defaultTaskEmoji}
                          key={task.id}
                          task={task}
                          onAdd={() => addNotebookTask(task)}
                          onTogglePin={() => togglePinned(task)}
                          onEdit={() => openComposer('notebook', task)}
                          onRename={(title) => renameNotebookTask(task.id, title)}
                          onDelete={() => removeNotebookTask(task)}
                          alreadyPlanned={Boolean(
                            tomorrowTasks.some((item) => item.notebookTaskId === task.id),
                          )}
                          dragging={draggedTaskId === task.id}
                          onDragStart={() => setDraggedTaskId(task.id)}
                          onDragEnd={() => setDraggedTaskId(null)}
                          onReorder={(sourceId, targetId = task.id) =>
                            reorderNotebook(sourceId, targetId)
                          }
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="empty-inline">
                      Pin a task from All tasks to make it part of each new day.
                    </div>
                  )}
                </div>
                <QuickAdd onSubmit={quickAdd} />
              </section>
            </>
          ) : view === 'notebook' ? (
            <>
              <section className="list-section">
                <div className="section-title-row">
                  <div>
                    <h2>Unplanned tasks</h2>
                  </div>
                  <span className="task-total">{unplannedNotebook.length}</span>
                </div>
                <div className="task-scroll" role="region" aria-label="Tasks" tabIndex={0}>
                  {unplannedNotebook.length ? (
                    <div className="task-list">
                      {unplannedNotebook.map((task) => (
                        <NotebookRow
                          defaultEmoji={defaultTaskEmoji}
                          key={task.id}
                          task={task}
                          onEdit={() => openComposer('notebook', task)}
                          onRename={(title) => renameNotebookTask(task.id, title)}
                          onDelete={() => removeNotebookTask(task)}
                          dragging={draggedTaskId === task.id}
                          onDragStart={() => setDraggedTaskId(task.id)}
                          onDragEnd={() => setDraggedTaskId(null)}
                          onReorder={(sourceId, targetId = task.id) =>
                            reorderNotebook(sourceId, targetId)
                          }
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="empty-inline">No tasks waiting to be planned.</div>
                  )}
                </div>
                <QuickAdd onSubmit={quickAdd} showCheckbox={false} />
              </section>
            </>
          ) : (
            <>
              <section className="list-section plan-section">
                <div className="section-title-row">
                  <div>
                    <span className="section-hint">
                      {prettyDate(view === 'tomorrow' ? tomorrow : today)}{' '}
                      <span className="muted-separator">·</span> {planTasks.length}{' '}
                      {planTasks.length === 1 ? 'item' : 'items'}
                    </span>
                  </div>
                  <span className="simple-progress">
                    {completed}/{planTasks.length} done
                  </span>
                </div>
                <div className="task-scroll" role="region" aria-label="Planned tasks" tabIndex={0}>
                  {openPlanTasks.length > 0 && (
                    <div className="task-list">
                      {openPlanTasks.map((task) => (
                        <TaskRow
                          defaultEmoji={defaultTaskEmoji}
                          key={task.id}
                          task={task}
                          isPinned={Boolean(
                            task.notebookTaskId &&
                            store.notebook.some(
                              (item) => item.id === task.notebookTaskId && item.pinned,
                            ),
                          )}
                          onTogglePin={() => togglePlanPin(task)}
                          dragging={draggedTaskId === task.id}
                          onDragStart={() => setDraggedTaskId(task.id)}
                          onDragEnd={() => setDraggedTaskId(null)}
                          onReorder={(sourceId, targetId = task.id) =>
                            reorderTask(sourceId, targetId, activeKey)
                          }
                          onToggle={() =>
                            updatePlan(activeKey, (items) =>
                              items.map((item) =>
                                item.id === task.id
                                  ? { ...item, completed: !item.completed }
                                  : item,
                              ),
                            )
                          }
                          onDelete={() =>
                            updatePlan(activeKey, (items) =>
                              items.filter((item) => item.id !== task.id),
                            )
                          }
                          onRename={(title) =>
                            updatePlan(activeKey, (items) =>
                              items.map((item) =>
                                item.id === task.id ? { ...item, title } : item,
                              ),
                            )
                          }
                          onEdit={() => openComposer('plan', task)}
                        />
                      ))}
                    </div>
                  )}
                  {openPlanTasks.length === 0 && completedPlanTasks.length === 0 && (
                    <EmptyState
                      title="Nothing planned yet"
                      body={
                        view === 'today'
                          ? 'Your plan will show up here.'
                          : 'Choose a task below or add a new one.'
                      }
                    />
                  )}
                  <QuickAdd onSubmit={quickAdd} />
                  {completedPlanTasks.length > 0 && (
                    <CompletedGroup
                      tasks={completedPlanTasks}
                      open={showCompleted}
                      onToggle={() => setShowCompleted((value) => !value)}
                      renderTask={(task) => (
                        <TaskRow
                          defaultEmoji={defaultTaskEmoji}
                          key={task.id}
                          task={task}
                          isPinned={Boolean(
                            task.notebookTaskId &&
                            store.notebook.some(
                              (item) => item.id === task.notebookTaskId && item.pinned,
                            ),
                          )}
                          onTogglePin={() => togglePlanPin(task)}
                          dragging={draggedTaskId === task.id}
                          onDragStart={() => setDraggedTaskId(task.id)}
                          onDragEnd={() => setDraggedTaskId(null)}
                          onReorder={(sourceId, targetId = task.id) =>
                            reorderTask(sourceId, targetId, activeKey)
                          }
                          onToggle={() =>
                            updatePlan(activeKey, (items) =>
                              items.map((item) =>
                                item.id === task.id
                                  ? { ...item, completed: !item.completed }
                                  : item,
                              ),
                            )
                          }
                          onDelete={() =>
                            updatePlan(activeKey, (items) =>
                              items.filter((item) => item.id !== task.id),
                            )
                          }
                          onRename={(title) =>
                            updatePlan(activeKey, (items) =>
                              items.map((item) =>
                                item.id === task.id ? { ...item, title } : item,
                              ),
                            )
                          }
                          onEdit={() => openComposer('plan', task)}
                        />
                      )}
                    />
                  )}
                </div>
                <div className="choose-notebook">
                  <button
                    className="choose-notebook-button"
                    aria-expanded={showNotebookPicker}
                    onClick={() => setShowNotebookPicker((open) => !open)}
                  >
                    <span aria-hidden="true">{showNotebookPicker ? '−' : '+'}</span>
                    <span className="choose-notebook-label">
                      {showNotebookPicker ? 'Close' : 'Choose from'}{' '}
                      <span aria-hidden="true">{pageEmojis.notebook}</span> All tasks
                    </span>
                  </button>
                  {showNotebookPicker && (
                    <div className="notebook-picker">
                      {unplannedNotebook.length ? (
                        unplannedNotebook.map((task) => (
                          <div className="picker-row" key={task.id}>
                            <span className="task-emoji">
                              {resolveTaskEmoji(task.emoji, defaultTaskEmoji)}
                            </span>
                            <span>{task.title}</span>
                            <button
                              className="plan-button"
                              onClick={() => addNotebookTask(task, activeKey)}
                            >
                              Add to plan <span>+</span>
                            </button>
                          </div>
                        ))
                      ) : (
                        <p className="picker-empty">No unplanned tasks. Add one in All tasks.</p>
                      )}
                    </div>
                  )}
                </div>
              </section>
            </>
          )}
        </main>
      )}
      {showColorPicker && (
        <PersonalizeDialog onClose={() => setShowColorPicker(false)}>
          <DefaultEmojiSetting emoji={defaultTaskEmoji} onChange={setDefaultTaskEmoji} />
          <p className="color-help">Choose a color or save your own.</p>
          <div className="palette-grid">
            {[
              ...palettes.filter((palette) => !hiddenPaletteNames.includes(palette.name)),
              ...favoritePalettes,
            ].map((palette) => (
              <div className="palette-row" key={`${palette.name}-${palette.color}`}>
                <button
                  type="button"
                  className={
                    'palette-option ' +
                    (accent.toLowerCase() === palette.color.toLowerCase() ? 'selected' : '')
                  }
                  onClick={() => chooseAccent(palette.color)}
                  aria-label={palette.name}
                  aria-pressed={accent.toLowerCase() === palette.color.toLowerCase()}
                >
                  <span style={{ background: palette.color }} />
                  <small>{palette.name}</small>
                </button>
                <button
                  type="button"
                  className="remove-palette"
                  aria-label={`Remove color ${palette.name}`}
                  onClick={() => {
                    if (palettes.includes(palette))
                      setHiddenPaletteNames((names) => [...names, palette.name])
                    else setFavoritePalettes((items) => items.filter((item) => item !== palette))
                  }}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
          <label className="custom-color">
            <span>Pick any color</span>
            <input
              type="color"
              value={accent}
              onChange={(event) => chooseAccent(event.target.value)}
              aria-label="Choose any custom color"
            />
          </label>
          <form
            className="save-color-favorite"
            onSubmit={(event) => {
              event.preventDefault()
              saveFavoriteColor()
            }}
          >
            <input
              type="text"
              value={favoriteColorName}
              onChange={(event) => setFavoriteColorName(event.target.value)}
              placeholder="Name this color"
              aria-label="Name your favorite color"
              maxLength={24}
            />
            <button type="submit" disabled={!favoriteColorName.trim()}>
              Add to favorites <span>＋</span>
            </button>
          </form>
          <div className="shape-options">
            <span>Checkmark shape</span>
            <div>
              {(
                [
                  ['circle', 'Circle'],
                  ['square', 'Square'],
                  ['rounded', 'Rounded'],
                  ['diamond', 'Diamond'],
                ] as const
              ).map(([shape, label]) => (
                <button
                  key={shape}
                  className={checkShape === shape ? 'selected' : ''}
                  onClick={() => setCheckShape(shape)}
                  aria-pressed={checkShape === shape}
                >
                  <i className={'shape-' + shape} />
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div
            className="shape-options mobile-text-options"
            role="group"
            aria-label="Mobile text size"
          >
            <span>Mobile text size</span>
            <div>
              {(['small', 'medium', 'large'] as const).map((size) => (
                <button
                  type="button"
                  key={size}
                  className={mobileTextSize === size ? 'selected' : ''}
                  aria-pressed={mobileTextSize === size}
                  onClick={() => setMobileTextSize(size)}
                >
                  {size === 'small' ? 'Small' : size === 'medium' ? 'Medium' : 'Large'}
                </button>
              ))}
            </div>
          </div>
        </PersonalizeDialog>
      )}
      {showHelp && (
        <HelpDialog
          isGuest={isGuest}
          onClose={() => {
            setShowHelp(false)
            try {
              window.localStorage.setItem(HELP_SEEN_KEY, '1')
            } catch {
              /* Help may show again next time. */
            }
          }}
        />
      )}

      {composerTarget && (
        <div
          className="modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeComposer()
          }}
        >
          <form className="task-modal" onSubmit={saveTask}>
            <div className="modal-heading">
              <div>
                <span className="note-kicker">
                  {composerTarget === 'notebook'
                    ? 'SAVE IT FOR WHEN IT FITS'
                    : view === 'tomorrow'
                      ? 'MAKE TOMORROW YOURS'
                      : 'ADD TO TODAY'}
                </span>
                <h2>
                  {editingId
                    ? 'Edit this item'
                    : composerTarget === 'notebook'
                      ? 'Add to your notebook'
                      : 'Add to your plan'}
                </h2>
              </div>
              <button type="button" className="modal-close" onClick={closeComposer}>
                ×
              </button>
            </div>
            <label className="input-label" htmlFor="task-title">
              What would you like to remember?
            </label>
            <div className="emoji-title-row">
              <div className="emoji-control">
                <button
                  type="button"
                  className="emoji-trigger"
                  aria-label="Choose an emoji"
                  onClick={() => setShowEmojiPicker((open) => !open)}
                >
                  {resolveTaskEmoji(newEmoji, defaultTaskEmoji)}
                </button>
                {showEmojiPicker && (
                  <AnchoredEmojiPopover onClose={() => setShowEmojiPicker(false)}>
                    <div className="emoji-picker-heading">
                      <span>Choose an emoji</span>
                      <button
                        type="button"
                        autoFocus
                        className="emoji-picker-close"
                        aria-label="Close emoji picker"
                        onClick={() => setShowEmojiPicker(false)}
                      >
                        ×
                      </button>
                    </div>
                    <Suspense fallback={<div className="emoji-loading">Loading emojis…</div>}>
                      <EmojiPicker
                        skinTonesDisabled
                        onEmojiClick={(data) => {
                          setNewEmoji(data.emoji)
                          setShowEmojiPicker(false)
                        }}
                        width="100%"
                        height={360}
                        autoFocusSearch={false}
                        previewConfig={{ showPreview: false }}
                      />
                    </Suspense>
                  </AnchoredEmojiPopover>
                )}
              </div>
              <input
                autoFocus
                id="task-title"
                className="task-input"
                value={newTask}
                onChange={(event) => setNewTask(event.target.value)}
                placeholder="Something small or something important…"
                maxLength={120}
              />
            </div>
            {composerTarget === 'notebook' && (
              <label className="pin-on-save">
                <input
                  type="checkbox"
                  checked={pinOnSave}
                  onChange={(event) => setPinOnSave(event.target.checked)}
                />
                <span>📍 Pin as a daily routine</span>
                <small>It will be added to each new tomorrow plan.</small>
              </label>
            )}
            <div className="modal-actions">
              <button type="button" className="cancel-button" onClick={closeComposer}>
                Maybe later
              </button>
              <button type="submit" className="add-button" disabled={!newTask.trim()}>
                {editingId
                  ? 'Save changes'
                  : composerTarget === 'notebook'
                    ? 'Save to notebook'
                    : 'Add to plan'}{' '}
                <span>↗</span>
              </button>
            </div>
          </form>
        </div>
      )}
      {toast && (
        <div className="toast">
          <span>✓</span>
          {toast}
        </div>
      )}
    </div>
  )
}

function HistoryCalendar({
  month,
  planDates,
  selectedDate,
  todayKey,
  onMonthChange,
  onSelect,
}: {
  month: string
  planDates: string[]
  selectedDate?: string
  todayKey: string
  onMonthChange: (month: string) => void
  onSelect: (date: string) => void
}) {
  const [year, monthNumber] = month.split('-').map(Number)
  const firstDay = new Date(year, monthNumber - 1, 1)
  const offset = (firstDay.getDay() + 6) % 7
  const dayCount = new Date(year, monthNumber, 0).getDate()
  const savedDates = new Set(planDates)
  const changeMonth = (step: number) =>
    onMonthChange(dateKey(new Date(year, monthNumber - 1 + step, 1)).slice(0, 7))
  return (
    <div className="history-list history-calendar" aria-label="Saved plans calendar">
      <div className="calendar-toolbar">
        <button type="button" aria-label="Previous month" onClick={() => changeMonth(-1)}>
          &lsaquo;
        </button>
        <input
          type="month"
          aria-label="Choose history month"
          value={month}
          onInput={(event) => {
            if (/^\d{4}-\d{2}$/.test(event.currentTarget.value))
              onMonthChange(event.currentTarget.value)
          }}
        />
        <button type="button" aria-label="Next month" onClick={() => changeMonth(1)}>
          &rsaquo;
        </button>
      </div>
      <div className="calendar-grid">
        {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((day) => (
          <span className="calendar-weekday" key={day}>
            {day}
          </span>
        ))}
        {Array.from({ length: offset }, (_, index) => (
          <span key={'blank-' + index} aria-hidden="true" />
        ))}
        {Array.from({ length: dayCount }, (_, index) => {
          const key = dateKey(new Date(year, monthNumber - 1, index + 1))
          const saved = savedDates.has(key)
          return (
            <button
              type="button"
              key={key}
              className={
                'calendar-day' +
                (saved ? ' has-plan' : '') +
                (selectedDate === key ? ' selected' : '')
              }
              disabled={!saved}
              aria-pressed={selectedDate === key}
              aria-current={key === todayKey ? 'date' : undefined}
              aria-label={
                prettyDate(new Date(year, monthNumber - 1, index + 1), {
                  month: 'long',
                  day: 'numeric',
                  year: 'numeric',
                }) + (saved ? ', saved plan' : ', no saved plan')
              }
              onClick={() => onSelect(key)}
            >
              {index + 1}
            </button>
          )
        })}
      </div>
      <p className="calendar-legend">
        <span aria-hidden="true" />
        Days with a saved plan
      </p>
    </div>
  )
}

function BrandMark() {
  return (
    <span className="brand-lockup" aria-hidden="true">
      <img className="brand-sun-layer" src="/day-ahead-sun.png" alt="" />
      <span className="brand-cutout-word">
        <span className="brand-letter brand-d">D</span>
        <span className="brand-letter brand-a1">a</span>
        <span className="brand-letter brand-y">y</span>
        <span className="brand-word-gap" />
        <span className="brand-letter brand-a2">A</span>
        <span className="brand-letter brand-h">h</span>
        <span className="brand-letter brand-e">e</span>
        <span className="brand-letter brand-a3">a</span>
        <span className="brand-letter brand-d2">d</span>
      </span>
    </span>
  )
}

function DefaultEmojiSetting({
  emoji,
  onChange,
}: {
  emoji: string
  onChange: (emoji: string) => void
}) {
  const [open, setOpen] = useState(false)
  return (
    <section className="default-emoji-setting">
      <button
        type="button"
        className="default-emoji-button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="default-emoji-preview" aria-hidden="true">
          {emoji}
        </span>
        <span>Default task emoji</span>
      </button>
      {open && (
        <div
          className="default-emoji-picker"
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.stopPropagation()
              setOpen(false)
            }
          }}
        >
          <div className="emoji-picker-heading">
            <span>Choose an emoji</span>
            <button
              type="button"
              className="emoji-picker-close"
              aria-label="Close default emoji picker"
              onClick={() => setOpen(false)}
            >
              ×
            </button>
          </div>
          <Suspense fallback={<div className="emoji-loading">Loading emojis…</div>}>
            <EmojiPicker
              skinTonesDisabled
              onEmojiClick={(data) => {
                onChange(data.emoji)
                setOpen(false)
              }}
              width="100%"
              height={340}
              autoFocusSearch={false}
              previewConfig={{ showPreview: false }}
            />
          </Suspense>
        </div>
      )}
    </section>
  )
}

function PersonalizeDialog({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    dialog.current?.showModal()
  }, [])
  return (
    <dialog
      ref={dialog}
      className="personalize-dialog"
      aria-labelledby="personalize-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) dialog.current?.close()
      }}
    >
      <div className="personalize-content">
        <div className="personalize-heading">
          <div>
            <span className="personalize-kicker">MAKE IT FEEL LIKE YOU</span>
            <h2 id="personalize-title">Personalize</h2>
          </div>
          <button
            type="button"
            className="modal-close"
            aria-label="Close personalization"
            autoFocus
            onClick={() => dialog.current?.close()}
          >
            ×
          </button>
        </div>
        <div className="personalize-body">{children}</div>
      </div>
    </dialog>
  )
}

const HELP_SEEN_KEY = 'day-ahead-help-seen'

const guestStorageHelpStep = [
  '💾',
  'Your data',
  'As a guest, your plans are saved only in this browser. They do not appear on other devices, and clearing browser data deletes them.',
]

function HelpDialog({ isGuest, onClose }: { isGuest: boolean; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    dialog.current?.showModal()
  }, [])
  return (
    <dialog
      ref={dialog}
      className="help-dialog"
      aria-labelledby="help-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) dialog.current?.close()
      }}
    >
      <div className="help-content">
        <div className="help-heading">
          <div className="help-logo" role="img" aria-label="Day Ahead">
            <BrandMark />
          </div>
          <h2 id="help-title">How to use</h2>
          <button
            type="button"
            className="modal-close"
            aria-label="Close help"
            autoFocus
            onClick={() => dialog.current?.close()}
          >
            ×
          </button>
        </div>
        <div className="help-body">
          <ul className="help-steps">
            {[
              ...(isGuest ? [guestStorageHelpStep] : []),
              [
                '🌇',
                'Tomorrow',
                'Start each day with your plan ready. Plan tomorrow tonight. It becomes Today at midnight.',
              ],
              [
                '🎨',
                'Personalize',
                'Choose a color and checkbox shape. Name your own color and tap Add to favorites to keep it.',
              ],
              [
                '🌱',
                'Default emoji',
                'Choose your default task emoji in Personalize. New tasks use it automatically. You can change it for each task.',
              ],
              [
                '📋',
                'All tasks',
                'Save tasks for later. Choose them when planning Today or Tomorrow.',
              ],
              ['📍', 'Pins', 'Tap a pin to repeat a task every day.'],
              ['😊', 'Emojis', 'Tap a page or task emoji to change it.'],
              ['✏️', 'Edit tasks', 'Tap the text to edit. Use × to delete.'],
              ['↕️', 'Move tasks', 'Drag the dots to change the order.'],
              ['🗓️', 'History', 'Tap a colored date to see your past plan.'],
            ].map(([emoji, title, description]) => (
              <li key={title}>
                <span className="help-step-emoji" aria-hidden="true">
                  {emoji}
                </span>
                <div>
                  <strong>{title}</strong>
                  <p>{description}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </dialog>
  )
}

function EditableTaskTitle({
  title,
  onRename,
}: {
  title: string
  onRename?: (title: string) => void
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(title)
  useEffect(() => setDraft(title), [title])
  function save() {
    const value = draft.trim()
    if (value && value !== title) onRename?.(value)
    else setDraft(title)
    setEditing(false)
  }
  if (!onRename) return <span className="task-title">{title}</span>
  return editing ? (
    <input
      className="task-title inline-task-input"
      aria-label="Edit task name"
      autoFocus
      value={draft}
      maxLength={120}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={save}
      onKeyDown={(event) => {
        if (event.key === 'Enter') event.currentTarget.blur()
        if (event.key === 'Escape') {
          setDraft(title)
          setEditing(false)
        }
      }}
    />
  ) : (
    <button
      type="button"
      className="task-title task-title-editable"
      aria-label={`Edit ${title}`}
      title="Click to edit"
      onClick={() => setEditing(true)}
    >
      {title}
    </button>
  )
}
function TaskDragHandle({
  taskId,
  onMove,
  onStart,
  onEnd,
}: {
  taskId: string
  onMove: (targetId: string) => void
  onStart?: () => void
  onEnd?: () => void
}) {
  const target = useRef<HTMLElement | null>(null)
  const active = useRef(false)
  const row = useRef<HTMLElement | null>(null)
  function clear() {
    target.current?.classList.remove('touch-drop-target')
    target.current = null
    active.current = false
    if (row.current) {
      row.current.draggable = true
      row.current = null
    }
    onEnd?.()
  }
  useEffect(
    () => () => {
      target.current?.classList.remove('touch-drop-target')
    },
    [],
  )
  return (
    <span
      className="drag-handle touch-drag-handle"
      title="Drag to reorder"
      aria-label="Drag to reorder"
      onPointerDown={(event) => {
        if (event.pointerType === 'mouse') return
        event.preventDefault()
        active.current = true
        // Mobile browsers start their own drag on draggable rows and cancel this touch drag, so pause it.
        row.current = event.currentTarget.closest<HTMLElement>('.task-row[draggable="true"]')
        if (row.current) row.current.draggable = false
        event.currentTarget.setPointerCapture(event.pointerId)
        onStart?.()
      }}
      onPointerMove={(event) => {
        if (!active.current) return
        const list = event.currentTarget.closest('.task-list')
        const scroller = event.currentTarget.closest('.task-scroll')
        if (scroller) {
          const bounds = scroller.getBoundingClientRect()
          if (event.clientY < bounds.top + 36) scroller.scrollTop -= 12
          else if (event.clientY > bounds.bottom - 36) scroller.scrollTop += 12
        }
        const row =
          document
            .elementFromPoint(event.clientX, event.clientY)
            ?.closest<HTMLElement>('.task-row') ?? null
        target.current?.classList.remove('touch-drop-target')
        target.current =
          row && row.closest('.task-list') === list && row.dataset.taskId !== taskId ? row : null
        target.current?.classList.add('touch-drop-target')
      }}
      onPointerUp={(event) => {
        if (!active.current) return
        const targetId = target.current?.dataset.taskId
        clear()
        if (event.currentTarget.hasPointerCapture(event.pointerId))
          event.currentTarget.releasePointerCapture(event.pointerId)
        if (targetId) onMove(targetId)
      }}
      onPointerCancel={clear}
      onLostPointerCapture={() => {
        if (active.current) clear()
      }}
    >
      ⠿
    </span>
  )
}

function TaskRow({
  defaultEmoji,
  task,
  onToggle,
  onTogglePin,
  isPinned = false,
  onDelete,
  onEdit,
  onRename,
  history,
  onRestore,
  onReorder,
  onDragStart,
  onDragEnd,
  dragging,
}: {
  defaultEmoji: string
  task: PlanTask
  onToggle?: () => void
  onTogglePin?: () => void
  isPinned?: boolean
  onDelete?: () => void
  onEdit?: () => void
  onRename?: (title: string) => void
  history?: boolean
  onRestore?: () => void
  onReorder?: (sourceId: string, targetId?: string) => void
  onDragStart?: () => void
  onDragEnd?: () => void
  dragging?: boolean
}) {
  return (
    <div
      data-task-id={task.id}
      className={
        'task-row ' +
        (task.completed ? 'is-complete ' : '') +
        (dragging ? 'is-dragging ' : '') +
        (onTogglePin && !history ? 'has-pin' : '')
      }
      draggable={!history && Boolean(onReorder)}
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = 'move'
        event.dataTransfer.setData('text/plain', task.id)
        onDragStart?.()
      }}
      onDragOver={(event) => {
        if (onReorder) {
          event.preventDefault()
          event.dataTransfer.dropEffect = 'move'
        }
      }}
      onDrop={(event) => {
        event.preventDefault()
        const sourceId = event.dataTransfer.getData('text/plain')
        if (sourceId) onReorder?.(sourceId)
      }}
      onDragEnd={onDragEnd}
    >
      {!history && (
        <TaskDragHandle
          taskId={task.id}
          onMove={(targetId) => onReorder?.(task.id, targetId)}
          onStart={onDragStart}
          onEnd={onDragEnd}
        />
      )}
      <button
        className={'check-button ' + (task.completed ? 'checked' : '')}
        aria-label={task.completed ? 'Mark as not done' : 'Mark as done'}
        onClick={onToggle}
        disabled={history}
      >
        {task.completed && <span>✓</span>}
      </button>
      {!history && (
        <button
          type="button"
          className={'task-emoji-edit'}
          aria-label={task.emoji ? 'Change task emoji' : 'Add task emoji'}
          title={task.emoji ? 'Change emoji' : 'Add emoji'}
          onClick={onEdit}
        >
          {resolveTaskEmoji(task.emoji, defaultEmoji)}
        </button>
      )}
      <EditableTaskTitle title={task.title} onRename={history ? undefined : onRename} />
      {history ? (
        <>
          {task.completed && <span className="history-status status-done">Done</span>}
          {!task.completed && (
            <button className="restore-button" onClick={onRestore}>
              Add to All tasks <span>+</span>
            </button>
          )}
        </>
      ) : (
        <div className="row-tools">
          {onTogglePin && (
            <button
              className={'pin-task-button ' + (isPinned ? 'is-pinned' : '')}
              aria-label={isPinned ? 'Unpin daily routine' : 'Pin for every day'}
              title={isPinned ? 'Unpin daily routine' : 'Pin for every day'}
              onClick={onTogglePin}
            >
              📍
            </button>
          )}
          <button
            className="delete-task-button"
            aria-label={'Remove ' + task.title}
            title="Delete task"
            onClick={onDelete}
          >
            ×
          </button>
        </div>
      )}
    </div>
  )
}
function NotebookRow({
  defaultEmoji,
  task,
  onAdd,
  onTogglePin,
  onEdit,
  onRename,
  onDelete,
  alreadyPlanned,
  onReorder,
  onDragStart,
  onDragEnd,
  dragging,
}: {
  defaultEmoji: string
  task: NotebookTask
  onAdd?: () => void
  onTogglePin?: () => void
  onEdit: () => void
  onRename: (title: string) => void
  onDelete: () => void
  alreadyPlanned?: boolean
  onReorder: (sourceId: string, targetId?: string) => void
  onDragStart: () => void
  onDragEnd: () => void
  dragging: boolean
}) {
  return (
    <div
      data-task-id={task.id}
      className={'task-row notebook-row ' + (dragging ? 'is-dragging' : '')}
      draggable
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = 'move'
        event.dataTransfer.setData('text/plain', task.id)
        onDragStart()
      }}
      onDragOver={(event) => {
        event.preventDefault()
        event.dataTransfer.dropEffect = 'move'
      }}
      onDrop={(event) => {
        event.preventDefault()
        const sourceId = event.dataTransfer.getData('text/plain')
        if (sourceId) onReorder(sourceId)
      }}
      onDragEnd={onDragEnd}
    >
      <TaskDragHandle
        taskId={task.id}
        onMove={(targetId) => onReorder?.(task.id, targetId)}
        onStart={onDragStart}
        onEnd={onDragEnd}
      />
      {!onAdd && <span className="task-marker" aria-hidden="true" />}
      {onAdd && (
        <button
          className={'check-button ' + (alreadyPlanned ? 'checked' : '')}
          disabled={alreadyPlanned}
          onClick={onAdd}
          aria-label={alreadyPlanned ? 'Already planned for tomorrow' : 'Add to tomorrow’s plan'}
        >
          {alreadyPlanned && <span>✓</span>}
        </button>
      )}
      <button
        type="button"
        className={'task-emoji-edit'}
        aria-label={task.emoji ? 'Change task emoji' : 'Add task emoji'}
        title={task.emoji ? 'Change emoji' : 'Add emoji'}
        onClick={onEdit}
      >
        {resolveTaskEmoji(task.emoji, defaultEmoji)}
      </button>
      <EditableTaskTitle title={task.title} onRename={onRename} />
      <div className="notebook-actions">
        {onTogglePin && (
          <button
            className={'pin-button ' + (task.pinned ? 'is-pinned' : '')}
            aria-label={task.pinned ? 'Unpin daily routine' : 'Pin for every day'}
            title={task.pinned ? 'Unpin daily routine' : 'Pin for every day'}
            onClick={onTogglePin}
          >
            📍
          </button>
        )}
        <div className="row-tools">
          <button
            className="delete-task-button"
            aria-label={'Delete ' + task.title}
            title="Delete task"
            onClick={onDelete}
          >
            ×
          </button>
        </div>
      </div>
    </div>
  )
}
function CompletedGroup({
  tasks,
  open,
  onToggle,
  renderTask,
}: {
  tasks: PlanTask[]
  open: boolean
  onToggle: () => void
  renderTask: (task: PlanTask) => ReactNode
}) {
  return (
    <div className="completed-group">
      <button className="completed-toggle" aria-expanded={open} onClick={onToggle}>
        <span className={'completed-chevron ' + (open ? 'open' : '')}>›</span>
        <span>
          {tasks.length} completed {tasks.length === 1 ? 'item' : 'items'}
        </span>
      </button>
      {open && <div className="task-list completed-list">{tasks.map(renderTask)}</div>}
    </div>
  )
}
function EmptyState({ title, body, onAdd }: { title: string; body: string; onAdd?: () => void }) {
  return (
    <div className="empty-state">
      <span className="empty-symbol">✳</span>
      <strong>{title}</strong>
      <p>{body}</p>
      {onAdd && (
        <button className="quiet-button" onClick={onAdd}>
          Add an item <span>↗</span>
        </button>
      )}
    </div>
  )
}
function QuickAdd({
  onSubmit,
  showCheckbox = true,
}: {
  onSubmit: (value: string) => void
  showCheckbox?: boolean
}) {
  const [value, setValue] = useState('')
  function submit(event: FormEvent) {
    event.preventDefault()
    if (!value.trim()) return
    onSubmit(value)
    setValue('')
  }
  return (
    <form className="quick-add" onSubmit={submit} aria-label="Add a task">
      <span className="drag-handle" aria-hidden="true">
        ⠿
      </span>
      {showCheckbox ? (
        <span className="quick-add-checkbox" aria-hidden="true" />
      ) : (
        <span className="quick-add-checkbox task-marker" aria-hidden="true" />
      )}
      <input
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="Tap here…"
        aria-label="New task"
        maxLength={120}
      />
      <button className="visually-hidden" type="submit">
        Add task
      </button>
    </form>
  )
}
export default App
