import { syncTaskEmoji, resolveTaskEmoji } from './taskEmoji.js'
import { AnchoredEmojiPopover } from './AnchoredEmojiPopover'
import { guestStorage, type PlannerStorage } from './plannerStorage.js'
import { Suspense, useEffect, useMemo, useState, type CSSProperties, type FormEvent } from 'react'
import { AuthScreen, type AuthMode } from './AuthScreen'
import { ProfileDialog, csrfHeaders, type Profile } from './ProfileDialog'
import { addDays, dateKey } from './dates.js'

import { BrandMark } from './components/BrandMark'
import { CompletedGroup } from './components/CompletedGroup'
import { DefaultEmojiSetting } from './components/DefaultEmojiSetting'
import { EmojiPicker } from './components/EmojiPicker'
import { EmptyState } from './components/EmptyState'
import { HelpDialog } from './components/HelpDialog'
import { HistoryCalendar } from './components/HistoryCalendar'
import { NotebookRow } from './components/NotebookRow'
import { PersonalizeDialog } from './components/PersonalizeDialog'
import { QuickAdd } from './components/QuickAdd'
import { TaskRow } from './components/TaskRow'
import {
  DEFAULT_ACCENT,
  FAVORITE_PALETTES_KEY,
  HELP_SEEN_KEY,
  PAGE_EMOJI_KEY,
  SHAPE_KEY,
  STORAGE_KEY,
  THEME_KEY,
  defaultPageEmojis,
  navItems,
  palettes,
} from './planner/constants'
import { prettyDate } from './planner/prettyDate'
import { createTaskId, readStore } from './planner/store'
import type {
  CheckShape,
  ComposerTarget,
  EmojiPage,
  NotebookTask,
  Palette,
  PlanTask,
  Store,
  View,
} from './planner/types'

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

export default App
