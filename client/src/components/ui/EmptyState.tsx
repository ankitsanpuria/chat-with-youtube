import type { ReactNode } from 'react'

interface EmptyStateProps {
  icon: ReactNode
  title: string
  description: string
  action?: ReactNode
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
      <span className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary-100 text-secondary-400">
        {icon}
      </span>
      <h3 className="text-sm font-semibold text-secondary-800">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-secondary-500">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
