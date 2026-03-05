type Role = 'user' | 'assistant'

type Message = {
  id: string
  role: Role
  content: string
  createdAt: string
}

type videoMetadata = {
    platform: string
    type: string
    id: string
    url: string
    title: string
    author: {
      displayName: string
    }
    media: {
      type: string
      duration: number
      thumbnailUrl: string
    }
    createdAt: string
  }
  