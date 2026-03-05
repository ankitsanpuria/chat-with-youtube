import { create } from 'zustand'

type ChatState = {
  messages: Message[]
  isSending: boolean
  threadId: string | undefined
  hasVideoContext: boolean
  videoMetadata: videoMetadata | undefined
}

type ChatActions = {
  addMessage: (message: Message) => void
  addMessages: (messages: Message[]) => void
  setIsSending: (isSending: boolean) => void
  setVideoMetaData: (videoMetadata: videoMetadata) => void
  reset: () => void
}

type ChatStore = ChatState & ChatActions

export const useChatStore = create<ChatStore>((set) => ({
  messages: [],
  isSending: false,
  threadId: undefined,
  hasVideoContext: false,
  videoMetadata: undefined,
  addMessage: (message) =>
    set((state) => ({
      messages: [...state.messages, message],
    })),
  addMessages: (messages) =>
    set((state) => ({
      messages: [...state.messages, ...messages],
    })),
  setIsSending: (isSending) => set({ isSending }),
  setVideoMetaData: (videoMetadata) => set({ videoMetadata, hasVideoContext: true, threadId: crypto.randomUUID() }),
  reset: () => set({ messages: [], isSending: false, hasVideoContext: false }),
}))

