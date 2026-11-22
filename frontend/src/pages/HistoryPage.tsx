import { useState } from 'react'
import { CompletedGroup } from '../components/CompletedGroup'
import { EmptyState } from '../components/EmptyState'
import { HistoryCalendar } from '../components/HistoryCalendar'
import { TaskRow } from '../components/TaskRow'
import { dateKey } from '../planner/dates'
import { prettyDate } from '../planner/dates'
import type { PlanTask } from '../planner/types'
import type { Planner } from '../planner/usePlannerStore'

/** A calendar of past plans and the tasks of the selected day. */
export function HistoryPage({
  planner,
  todayKey,
  defaultEmoji,
}: {
  planner: Planner
  todayKey: string
  defaultEmoji: string
}) {
  const [month, setMonth] = useState(() => dateKey(new Date()).slice(0, 7))
  const [chosenDate, setChosenDate] = useState<string | null>(null)
  const [showCompleted, setShowCompleted] = useState(true)
  // Until a day is chosen, show the newest saved plan in the visible month.
  const selectedDate = chosenDate ?? planner.historyDates.find((key) => key.startsWith(month))
  const tasks = selectedDate ? (planner.store.plans[selectedDate] ?? []) : []
  const openTasks = tasks.filter((task) => !task.completed)
  const completedTasks = tasks.filter((task) => task.completed)

  const renderTask = (task: PlanTask) => (
    <TaskRow
      defaultEmoji={defaultEmoji}
      key={task.id}
      task={task}
      history
      onRestore={() => selectedDate && planner.addHistoryTaskToAllTasks(task, selectedDate)}
    />
  )

  return (
    <section className="history-layout">
      <HistoryCalendar
        month={month}
        planDates={planner.historyDates}
        selectedDate={selectedDate}
        todayKey={todayKey}
        onMonthChange={(nextMonth) => {
          setMonth(nextMonth)
          setChosenDate(null)
          setShowCompleted(true)
        }}
        onSelect={(key) => {
          setChosenDate(key)
          setShowCompleted(true)
        }}
      />
      <div className="history-detail">
        <div className="section-title-row">
          <h2>
            {selectedDate
              ? prettyDate(new Date(selectedDate + 'T12:00:00'), {
                  weekday: 'long',
                  month: 'long',
                  day: 'numeric',
                })
              : 'No saved plans this month'}
          </h2>
        </div>
        <div className="task-scroll" role="region" aria-label="Past tasks" tabIndex={0}>
          {tasks.length ? (
            <>
              {openTasks.length > 0 && <div className="task-list">{openTasks.map(renderTask)}</div>}
              {completedTasks.length > 0 && (
                <CompletedGroup
                  tasks={completedTasks}
                  open={showCompleted}
                  onToggle={() => setShowCompleted((value) => !value)}
                  renderTask={renderTask}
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
  )
}
