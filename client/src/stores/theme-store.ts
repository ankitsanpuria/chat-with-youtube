import { create } from 'zustand'

const themes = ['default', 'midnight'] as const

export type Theme = (typeof themes)[number]

function getInitialTheme(): Theme {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return 'midnight'
  }

  const stored = window.localStorage.getItem('chat_theme') as Theme | null
  if (stored && (themes as readonly string[]).includes(stored)) return stored

  const fromDom = document.documentElement.getAttribute('data-theme') as Theme | null
  if (fromDom && (themes as readonly string[]).includes(fromDom)) return fromDom

  return 'midnight'
}

type ThemeState = {
  theme: Theme
}

type ThemeActions = {
  setTheme: (theme: Theme) => void
  toggleTheme: () => void
}

type ThemeStore = ThemeState & ThemeActions

function applyTheme(theme: Theme) {
  if (typeof document === 'undefined' || typeof window === 'undefined') return
  document.documentElement.setAttribute('data-theme', theme)
  window.localStorage.setItem('chat_theme', theme)
}

export const useThemeStore = create<ThemeStore>((set, get) => ({
  theme: getInitialTheme(),
  setTheme: (theme) => {
    applyTheme(theme)
    set({ theme })
  },
  toggleTheme: () => {
    const next: Theme = get().theme === 'midnight' ? 'default' : 'midnight'
    applyTheme(next)
    set({ theme: next })
  },
}))

