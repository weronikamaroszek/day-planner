import { useEffect, useState } from 'react'
import { useAccount } from './account/useAccount'
import { AuthScreen, type AuthMode } from './account/AuthScreen'
import { AppHeader } from './components/AppHeader'
import { HelpDialog } from './components/HelpDialog'
import { PageHeading } from './components/PageHeading'
import { PersonalizeDialog } from './components/PersonalizeDialog'
import { TaskEditDialog, type EditingTask, type TaskChanges } from './components/TaskEditDialog'
import { addDays, dateKey } from './planner/dates'
import { HistoryPage } from './pages/HistoryPage'
import { NotebookPage } from './pages/NotebookPage'
import { PlanPage } from './pages/PlanPage'
import { RoutinesPage } from './pages/RoutinesPage'
import { HELP_SEEN_KEY } from './planner/constants'
import { PersonalizeSettings } from './planner/PersonalizeSettings'
import { themeStyle } from './planner/theme'
import type { View } from './planner/types'
import { usePlannerStore } from './planner/usePlannerStore'
import { usePreferences } from './planner/usePreferences'
import { useToday } from './planner/useToday'
import { guestStorage, type PlannerStorage } from './planner/plannerStorage'
import { ProfileDialog } from './account/ProfileDialog'

// Only the owner has an account, so there is no Sign in button; the owner opens /login directly.
const LOGIN_PATH = '/login'
const onLoginPage = () => window.location.pathname === LOGIN_PATH
/** Back to "/" without a reload, so a later reload or remount does not open sign-in again. */
function leaveLoginPage() {
  if (onLoginPage()) window.history.replaceState(null, '', '/')
}

/**
 * The planner screen. It connects the data hooks (tasks, preferences, account, date)
 * with the header, the current page and the dialogs.
 */
function App({
  storage = guestStorage,
  onSessionChanged,
  beforeSignOut,
}: {
  storage?: PlannerStorage
  onSessionChanged?: () => void
  beforeSignOut?: () => Promise<boolean>
}) {
  const [view, setView] = useState<View>('today')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [authMode, setAuthMode] = useState<AuthMode | null>(() => (onLoginPage() ? 'login' : null))
  const [editing, setEditing] = useState<EditingTask | null>(null)
  const [showPersonalize, setShowPersonalize] = useState(false)
  const [showProfile, setShowProfile] = useState(false)
  const [pageEmojiPickerOpen, setPageEmojiPickerOpen] = useState(false)
  // Show help once per browser on first use; it stays available under About & help.
  const [showHelp, setShowHelp] = useState(() => {
    if (onLoginPage()) return false
    try {
      return window.localStorage.getItem(HELP_SEEN_KEY) === null
    } catch {
      return false
    }
  })
  const [toast, setToast] = useState('')
  // Bumped when the language changes, so every component renders the new texts.
  const [, setLanguageVersion] = useState(0)
  useEffect(() => {
    if (!toast) return
    const timeout = window.setTimeout(() => setToast(''), 2600)
    return () => window.clearTimeout(timeout)
  }, [toast])

  const today = useToday()
  const tomorrow = addDays(today, 1)
  const todayKey = dateKey(today)
  const tomorrowKey = dateKey(tomorrow)
  const preferences = usePreferences(storage)
  const { defaultTaskEmoji, accent, pageEmojis, setPageEmojis, checkShape } = preferences
  const planner = usePlannerStore({ storage, todayKey, tomorrowKey, notify: setToast })
  const account = useAccount({
    beforeSignOut,
    onSessionChanged,
    onSignedOut: () => setMobileMenuOpen(false),
  })

  const openCount = (key: string) =>
    (planner.store.plans[key] ?? []).filter((task) => !task.completed).length
  const navCounts: Partial<Record<View, number>> = {
    today: openCount(todayKey),
    tomorrow: openCount(tomorrowKey),
    notebook: planner.unplannedNotebook.length || undefined,
    routines: planner.pinnedTasks.length || undefined,
  }

  function closeAuth() {
    leaveLoginPage()
    setAuthMode(null)
  }
  function navigate(next: View) {
    closeAuth()
    setView(next)
    setMobileMenuOpen(false)
    setPageEmojiPickerOpen(false)
  }
  function openAccount(fromMobile: boolean) {
    if (!fromMobile || !account.profile) setMobileMenuOpen(false)
    setShowPersonalize(false)
    setPageEmojiPickerOpen(false)
    if (account.profile) account.setAccountMenu((open) => !open)
    else setAuthMode('login')
  }
  function openProfile() {
    account.setAccountMenu(false)
    setMobileMenuOpen(false)
    setShowProfile(true)
  }
  function openHelp() {
    setShowHelp(true)
    setShowPersonalize(false)
    setPageEmojiPickerOpen(false)
    setMobileMenuOpen(false)
  }
  function closeHelp() {
    setShowHelp(false)
    try {
      window.localStorage.setItem(HELP_SEEN_KEY, '1')
    } catch {
      /* Help may show again next time. */
    }
  }
  function saveEditedTask(changes: TaskChanges) {
    if (!editing) return
    const dayKey = view === 'tomorrow' ? tomorrowKey : todayKey
    if (editing.target === 'notebook') planner.updateNotebookTask(editing.task.id, changes)
    else planner.updatePlanTask(dayKey, editing.task.id, changes)
    setEditing(null)
  }

  return (
    <div
      className={'app-shell' + (authMode ? ' showing-auth' : '')}
      style={themeStyle(accent, checkShape)}
      data-background={preferences.colorChosen ? 'accent' : 'neutral'}
      data-check-shape={checkShape}
      data-mobile-text-size={preferences.mobileTextSize}
    >
      <AppHeader
        view={view}
        today={today}
        accent={accent}
        pageEmojis={pageEmojis}
        navCounts={navCounts}
        account={{
          profile: account.profile,
          menuOpen: account.accountMenu,
          error: account.accountError,
          onOpen: openAccount,
          onOpenProfile: openProfile,
          onSignOut: () => void account.signOut(),
        }}
        menuOpen={mobileMenuOpen}
        onMenuOpenChange={setMobileMenuOpen}
        onHome={() => navigate('today')}
        onNavigate={navigate}
        onOpenHelp={openHelp}
        personalizeOpen={showPersonalize}
        onOpenPersonalize={() => {
          setMobileMenuOpen(false)
          setShowPersonalize(true)
        }}
        onLanguageChange={() => setLanguageVersion((version) => version + 1)}
      />

      {showProfile && account.profile && (
        <ProfileDialog
          profile={account.profile}
          onClose={() => setShowProfile(false)}
          onSaved={account.setProfile}
        />
      )}
      {authMode ? (
        <AuthScreen
          key={authMode}
          mode={authMode}
          onModeChange={setAuthMode}
          onBack={closeAuth}
          onSignedIn={() => {
            closeAuth()
            setView('today')
            onSessionChanged?.()
            void account.refreshProfile()
          }}
        />
      ) : (
        <main className="page-content">
          <PageHeading
            view={view}
            emoji={pageEmojis[view]}
            pickerOpen={pageEmojiPickerOpen}
            onTogglePicker={setPageEmojiPickerOpen}
            onPickEmoji={(emoji) => setPageEmojis((current) => ({ ...current, [view]: emoji }))}
          />
          {view === 'history' ? (
            <HistoryPage planner={planner} todayKey={todayKey} defaultEmoji={defaultTaskEmoji} />
          ) : view === 'routines' ? (
            <RoutinesPage
              planner={planner}
              defaultEmoji={defaultTaskEmoji}
              onEdit={(task) => setEditing({ target: 'notebook', task })}
            />
          ) : view === 'notebook' ? (
            <NotebookPage
              planner={planner}
              defaultEmoji={defaultTaskEmoji}
              onEdit={(task) => setEditing({ target: 'notebook', task })}
            />
          ) : (
            <PlanPage
              key={view}
              planner={planner}
              date={view === 'tomorrow' ? tomorrow : today}
              dayKey={view === 'tomorrow' ? tomorrowKey : todayKey}
              isToday={view === 'today'}
              defaultEmoji={defaultTaskEmoji}
              notebookEmoji={pageEmojis.notebook}
              onEdit={(task) => setEditing({ target: 'plan', task })}
            />
          )}
        </main>
      )}

      {showPersonalize && (
        <PersonalizeDialog onClose={() => setShowPersonalize(false)}>
          <PersonalizeSettings preferences={preferences} notify={setToast} />
        </PersonalizeDialog>
      )}
      {showHelp && (
        <HelpDialog
          onClose={closeHelp}
          onLanguageChange={() => setLanguageVersion((version) => version + 1)}
        />
      )}
      {editing && (
        <TaskEditDialog
          key={editing.task.id}
          target={editing.target}
          task={editing.task}
          forTomorrow={view === 'tomorrow'}
          defaultEmoji={defaultTaskEmoji}
          onSave={saveEditedTask}
          onClose={() => setEditing(null)}
        />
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
