import { useState } from 'react'
import { useChatStore } from './chat-store'
import { request, ApiError } from '../../lib/api-client'
import { useShallow } from 'zustand/shallow'

/**
 * {
    "status": "success",
    "data": {
        "platform": "youtube",
        "type": "video",
        "id": "_6mlmRJHxNo",
        "url": "https://www.youtube.com/watch?v=_6mlmRJHxNo",
        "title": "The Oak Tree — US English accent (TheFableCottage.com)",
        "author": {
            "displayName": "The Fable Cottage"
        },
        "media": {
            "type": "video",
            "duration": 159,
            "thumbnailUrl": "https://i.ytimg.com/vi_webp/_6mlmRJHxNo/maxresdefault.webp"
        },
        "createdAt": "2023-06-14T00:00:00.000Z"
    }
}
    
 */



function isYouTubeUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return /(^|\.)youtube\.com$/.test(url.hostname) || url.hostname === 'youtu.be'
  } catch {
    return false
  }
}

function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return 'Unknown duration'
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  if (mins === 0) return `${secs}s`
  return `${mins}m ${secs.toString().padStart(2, '0')}s`
}

export default function VideoSourceForm() {
  const [value, setValue] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const { reset, addMessage, setVideoMetaData, videoMetadata } = useChatStore(useShallow(state => ({
    reset: state.reset,
    addMessage: state.addMessage,
    setVideoMetaData: state.setVideoMetaData,
    videoMetadata: state.videoMetadata,
  })))

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    const trimmed = value.trim()
    if (!trimmed) {
      setError('Please paste a YouTube URL.')
      return
    }
    if (!isYouTubeUrl(trimmed)) {
      setError('That does not look like a valid YouTube URL.')
      return
    }

    setError(null)
    setIsSubmitting(true)

    try {
      const response = await request('/fetch-video', {
        method: 'POST',
        body: { videoUrl: trimmed },
      }) satisfies {status: 'success' | 'error', message: string, data: videoMetadata}

      if (response.status === 'error') {
        setError(response.message)
        return
      }

      const data = response.data

      reset()
      setVideoMetaData(data)
      setValue('')

      const createdAt = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      })

      const contentLines = [
        'Loaded YouTube video as context:',
        '',
        `Title: ${data.title}`,
        
      ]

      addMessage({
        id: crypto.randomUUID(),
        role: 'assistant',
        content: contentLines.join('\n'),
        createdAt,
      })
    } catch (error) {
      if (error instanceof ApiError) {
        setError(error.message || 'Could not fetch video details.')
      } else {
        setError('Could not fetch video details.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <>
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-secondary-200 bg-surface-raised px-4 py-3 text-xs text-secondary-600 flex flex-col gap-2"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <span className="text-[11px] font-medium text-secondary-800">Video source</span>
          <span className="text-[11px] text-secondary-500">
            Paste a YouTube URL to load it into the chat.
          </span>
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <div className="flex gap-2">
          <input
            type="url"
            inputMode="url"
            placeholder="https://www.youtube.com/watch?v=..."
            value={value}
            onChange={(event) => setValue(event.target.value)}
            className="flex-1 rounded-lg border border-secondary-200 bg-surface-inset px-3 py-1.5 text-xs text-secondary-800 placeholder:text-secondary-500 focus:border-primary-400 focus:ring-1 focus:ring-primary-400"
          />
          <button
            type="submit"
            disabled={isSubmitting || !value.trim()}
            className="inline-flex items-center justify-center whitespace-nowrap rounded-lg bg-primary-600 px-3 py-1.5 text-xs font-medium text-secondary-50 shadow-sm hover:bg-primary-700 disabled:opacity-60 disabled:hover:bg-primary-600"
          >
            {isSubmitting ? 'Loading…' : 'Load'}
          </button>
        </div>
        {error && <p className="text-[11px] text-tertiary-600">{error}</p>}
      </div>
    </form>
    {videoMetadata && (
      <div className="flex flex-col gap-1.5">
        <div className="flex gap-2">
          <img src={videoMetadata.media.thumbnailUrl} alt={videoMetadata.title} className="w-16 h-9 rounded-lg" />
          <div className="flex flex-col gap-0.5">
            <span className="text-[11px] font-medium text-secondary-800">Video source</span>
            <span className="text-[11px] text-secondary-500">
              {videoMetadata.title}
            </span>
            <span className="text-[11px] text-secondary-500">
              {videoMetadata.author.displayName}
            </span>
            <span className="text-[11px] text-secondary-500">
              {videoMetadata.media.duration}
            </span>
            <span className="text-[11px] text-secondary-500">
              {videoMetadata.url}
            </span>
            <span className="text-[11px] text-secondary-500">
              {videoMetadata.createdAt}
            </span>
          </div>
        </div>
      </div>
    )}
    </>
  )
}

