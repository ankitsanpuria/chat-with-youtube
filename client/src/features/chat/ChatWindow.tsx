import { useOptimistic, useState, useTransition } from "react"
import { SendIcon } from "../../components/icons"
import { useChatStore } from "./chat-store"
import { useShallow } from "zustand/shallow"
import { request } from "../../lib/api-client"

function ChatWindow() {
  const {messages, addMessages, setIsSending, isSending, threadId} = useChatStore(useShallow((state) => {
    return {
      messages: state.messages,
      isSending: state.isSending,
      addMessages: state.addMessages,
      setIsSending: state.setIsSending,
      threadId: state.threadId,
    }
}))

  const [optimisticMessages, addOptimisticMessage] = useOptimistic<Message[], Message>(
    messages,
    (current, newMessage) => [...current, newMessage],
  )
  const [, startOptimisticTransition] = useTransition()
  
  const [input, setInput] = useState('')


    const handleSubmit = async () => {
        const trimmed = input.trim()
        if (!trimmed || isSending) return
    
        const now = new Date()
        const userMessage: Message = {
          id: crypto.randomUUID(),
          role: 'user',
          content: trimmed,
          createdAt: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        }
    
        startOptimisticTransition(() => {
          addOptimisticMessage(userMessage)
        })
        setInput('')
        setIsSending(true)
    
        try {
            const response = await request<{status: string, data: string, threadId: string, videoId: string}>('/generate', {
                method: 'POST',
                body: {
                    prompt: trimmed,
                    threadId,
                    videoId: useChatStore.getState().videoMetadata?.id,
                },
            })

            //sample response
            /*
            {
    "status": "success",
    "data": "The dog ran home with the bone, went through the park, and onto a bridge—then he leapt off the bridge into the water. He later swam to shore.",
    "threadId": "bd10756e-7df3-486a-9163-067bb4c712fd",
    "videoId": "Oq-vK6nyPDY"
}
     */

            if (response.status === 'success') {
                const assistantMessage: Message = {
                    id: crypto.randomUUID(),
                    role: 'assistant',
                    content: response.data,
                    createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                }
                addMessages([userMessage, assistantMessage])
            }
    
        } finally {
          setIsSending(false)
        }
      }

    return (
        <div className="flex flex-col rounded-2xl bg-surface-raised border border-secondary-200 shadow-lg">
            <div className="flex-1 bg-surface-inset/60">
              <div className="h-full overflow-y-auto px-4 py-3 space-y-3">
                {optimisticMessages.length === 0 && !isSending && (
                  <div className="h-full flex items-center justify-center">
                    <div className="text-center text-xs text-secondary-500 max-w-xs">
                      Start a conversation by typing a message below. Your chat history will appear
                      here.
                    </div>
                  </div>
                )}

                {optimisticMessages.map((message) => {
                  const isUser = message.role === 'user'
                  return (
                    <div
                      key={message.id}
                      className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                    >
                      <div className="flex max-w-[82%] flex-col gap-1 sm:max-w-[78%]">
                        <div
                          className={[
                            'rounded-2xl px-3 py-2 text-sm leading-relaxed',
                            isUser
                              ? 'bg-primary-600 text-secondary-50 rounded-br-sm'
                              : 'bg-surface-raised border border-secondary-200 text-secondary-800 rounded-bl-sm',
                          ].join(' ')}
                        >
                          {message.content}
                        </div>
                        <span className="text-[10px] text-secondary-500 self-end">
                          {isUser ? 'You' : 'Assistant'} · {message.createdAt}
                        </span>
                      </div>
                    </div>
                  )
                })}

                {isSending && (
                  <div className="flex justify-start">
                    <div className="flex items-center gap-2 rounded-2xl bg-surface-raised border border-secondary-200 px-3 py-2">
                      <span className="inline-flex h-2.5 w-2.5 animate-pulse rounded-full bg-secondary-400" />
                      <span className="text-xs text-secondary-600">Thinking…</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <form
              onSubmit={handleSubmit}
              className="border-t border-secondary-200 bg-surface-raised px-3 py-3 flex items-end gap-3 sm:px-4"
            >
              <label className="sr-only" htmlFor="chat-input">
                Message
              </label>
              <textarea
                id="chat-input"
                rows={1}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="Send a message…"
                className="flex-1 resize-none max-h-32 rounded-xl bg-surface-inset px-3 py-2 text-sm text-secondary-800 placeholder:text-secondary-500 border border-transparent focus:border-primary-400 focus:ring-1 focus:ring-primary-400 shadow-inner/10"
              />
              <button
                type="button"
                onClick={handleSubmit}
                disabled={!input.trim() || isSending}
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-full bg-primary-600 text-secondary-50 shadow-sm hover:bg-primary-700 disabled:opacity-60 disabled:hover:bg-primary-600"
              >
                {isSending ? (
                  <span className="h-4 w-4 rounded-full border-2 border-secondary-50 border-t-transparent animate-spin" />
                ) : (
                  <SendIcon className="h-4 w-4" />
                )}
                <span className="sr-only">Send message</span>
              </button>
            </form>
          </div>
    )
}

export default ChatWindow