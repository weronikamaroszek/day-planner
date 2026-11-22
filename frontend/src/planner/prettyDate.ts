export const prettyDate = (
  date: Date,
  options: Intl.DateTimeFormatOptions = { weekday: 'long', month: 'long', day: 'numeric' },
) => new Intl.DateTimeFormat('en-US', options).format(date)
