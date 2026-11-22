import { useState } from 'react'
import { DefaultEmojiSetting } from '../components/DefaultEmojiSetting'
import { palettes } from './constants'
import type { Preferences } from './usePreferences'

/** The contents of the Personalize dialog: emoji, colours, checkbox shape and text size. */
export function PersonalizeSettings({
  preferences,
  notify,
}: {
  preferences: Preferences
  notify: (message: string) => void
}) {
  const {
    mobileTextSize,
    setMobileTextSize,
    defaultTaskEmoji,
    setDefaultTaskEmoji,
    accent,
    chooseAccent,
    favoritePalettes,
    setFavoritePalettes,
    hiddenPaletteNames,
    setHiddenPaletteNames,
    checkShape,
    setCheckShape,
  } = preferences
  const [favoriteColorName, setFavoriteColorName] = useState('')
  function saveFavoriteColor() {
    const name = favoriteColorName.trim()
    if (!name) return
    if (
      favoritePalettes.some(
        (palette) => palette.name.toLocaleLowerCase() === name.toLocaleLowerCase(),
      )
    ) {
      notify('A favorite color already uses that name')
      return
    }
    setFavoritePalettes((current) => [...current, { name, color: accent }])
    setFavoriteColorName('')
    notify(`${name} added to your color palette`)
  }

  return (
    <>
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
      <div className="shape-options mobile-text-options" role="group" aria-label="Mobile text size">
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
    </>
  )
}
