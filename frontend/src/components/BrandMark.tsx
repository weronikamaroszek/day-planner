/**
 * The "Day Ahead" logo. Each letter is its own element so the CSS can place and style it.
 *
 * Hidden from screen readers (used by blind and low-vision people): otherwise they would read
 * the logo letter by letter. They hear the name from the link around the logo instead,
 * which has aria-label="Day Ahead" (see AppHeader).
 */
export function BrandMark() {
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
