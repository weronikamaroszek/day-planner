import { useState } from 'react'
import { DefaultEmojiSetting } from '../components/DefaultEmojiSetting'
import { palettes } from './constants'
import type { Preferences } from './usePreferences'
import { t } from '../i18n'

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
    resetToDefaults,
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
      notify(t.toast.colorNameTaken)
      return
    }
    setFavoritePalettes((current) => [...current, { name, color: accent }])
    setFavoriteColorName('')
    notify(t.toast.colorAdded(name))
  }

  // Built-in colours are stored by their English name; custom colours show the name the user typed.
  const paletteLabel = (name: string) => t.personalize.paletteNames[name] ?? name

  return (
    <>
      <DefaultEmojiSetting emoji={defaultTaskEmoji} onChange={setDefaultTaskEmoji} />
      <p className="color-help">{t.personalize.colorHelp}</p>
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
              aria-label={paletteLabel(palette.name)}
              aria-pressed={accent.toLowerCase() === palette.color.toLowerCase()}
            >
              <span style={{ background: palette.color }} />
              <small>{paletteLabel(palette.name)}</small>
            </button>
            <button
              type="button"
              className="remove-palette"
              aria-label={t.personalize.removeColor(paletteLabel(palette.name))}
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
        <span>{t.personalize.pickAnyColor}</span>
        <input
          type="color"
          value={accent}
          onChange={(event) => chooseAccent(event.target.value)}
          aria-label={t.personalize.chooseAnyColor}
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
          placeholder={t.personalize.nameColor}
          aria-label={t.personalize.nameFavorite}
          maxLength={24}
        />
        <button type="submit" disabled={!favoriteColorName.trim()}>
          {t.personalize.addFavorite} <span>＋</span>
        </button>
      </form>
      <div className="shape-options">
        <span>{t.personalize.checkShape}</span>
        <div>
          {(['circle', 'square', 'rounded', 'diamond'] as const).map((shape) => (
            <button
              key={shape}
              className={checkShape === shape ? 'selected' : ''}
              onClick={() => setCheckShape(shape)}
              aria-pressed={checkShape === shape}
            >
              <i className={'shape-' + shape} />
              {t.personalize.shapes[shape]}
            </button>
          ))}
        </div>
      </div>
      <div
        className="shape-options mobile-text-options"
        role="group"
        aria-label={t.personalize.mobileTextSize}
      >
        <span>{t.personalize.mobileTextSize}</span>
        <div>
          {(['small', 'medium', 'large'] as const).map((size) => (
            <button
              type="button"
              key={size}
              className={mobileTextSize === size ? 'selected' : ''}
              aria-pressed={mobileTextSize === size}
              onClick={() => setMobileTextSize(size)}
            >
              {t.personalize.textSizes[size]}
            </button>
          ))}
        </div>
      </div>
      <button
        type="button"
        className="reset-settings"
        onClick={() => {
          if (window.confirm(t.personalize.confirmReset)) resetToDefaults()
        }}
      >
        {t.personalize.resetSettings}
      </button>
    </>
  )
}
