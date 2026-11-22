/** The local calendar date as "YYYY-MM-DD". Plans are stored under this key. */
export const dateKey = (date: Date): string =>
  date.getFullYear() +
  '-' +
  String(date.getMonth() + 1).padStart(2, '0') +
  '-' +
  String(date.getDate()).padStart(2, '0')

/** A copy of the date moved by a number of days. Works across month and year ends. */
export const addDays = (date: Date, amount: number): Date => {
  const copy = new Date(date)
  copy.setDate(copy.getDate() + amount)
  return copy
}

/** A readable date such as "Sunday, November 22". */
export const prettyDate = (
  date: Date,
  options: Intl.DateTimeFormatOptions = { weekday: 'long', month: 'long', day: 'numeric' },
): string => new Intl.DateTimeFormat('en-US', options).format(date)
