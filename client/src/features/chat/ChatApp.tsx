import { useTransition } from 'react'
import { MoonIcon, SunIcon } from '../../components/icons'
import AsideRight from './AsideRight'
import ChatWindow from './ChatWindow'
import { useThemeStore } from '../../stores/theme-store'
import VideoSourceForm from './VideoSourceForm'
import { useChatStore } from './chat-store'

export function ChatApp() {
  const theme = useThemeStore((state) => state.theme)
  const toggleTheme = useThemeStore((state) => state.toggleTheme)
  const hasVideoContext = useChatStore((state) => state.hasVideoContext)

  const [isThemePending, startThemeTransition] = useTransition()

  const isDark = theme === 'midnight'

  const handleToggleTheme = () => {
    startThemeTransition(() => {
      toggleTheme()
    })
  }

  return (
    <div className="min-h-screen bg-surface text-secondary-800">
      <div className="mx-auto flex min-h-screen w-full max-w-5xl flex-col px-4 py-4 md:py-6 lg:py-8">
        <header className="flex items-center justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <h1 className="text-base font-semibold text-secondary-800 md:text-lg">AI Chat</h1>
            <p className="text-xs text-secondary-500 md:text-[13px]">
              Minimal, responsive interface for AI conversations.
            </p>
          </div>
          <button
            type="button"
            onClick={handleToggleTheme}
            aria-pressed={isDark}
            aria-busy={isThemePending}
            className="inline-flex items-center gap-2 rounded-full bg-surface-inset border border-secondary-300 px-3 py-1.5 text-xs text-secondary-600 hover:bg-secondary-50"
          >
            <span className="inline-flex h-4 w-4 items-center justify-center">
              {isDark ? (
                <SunIcon className="h-3.5 w-3.5 text-secondary-600" />
              ) : (
                <MoonIcon className="h-3.5 w-3.5 text-secondary-600" />
              )}
            </span>
            <span>{isDark ? 'Light mode' : 'Dark mode'}</span>
          </button>
        </header>

        <section className="mt-4 flex-1 grid gap-4 md:mt-6 md:grid-cols-[minmax(0,2.3fr)_minmax(0,1.2fr)]">
          <div className="flex flex-col gap-3">
            <VideoSourceForm />
            {hasVideoContext ? (
              <ChatWindow />
            ) : (
              <div className="flex flex-1 items-center justify-center rounded-2xl bg-surface-raised border border-dashed border-secondary-300 px-4 py-6 text-xs text-secondary-500">
                Load a YouTube video above to start chatting.
              </div>
            )}
          </div>

          <AsideRight />
        </section>
      </div>
    </div>
  )
}

