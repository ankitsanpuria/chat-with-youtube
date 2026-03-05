import type { ReactNode } from 'react'
import { Shield, Users, Building2, Zap } from './ui/icons'

const features = [
  { Icon: Users, text: 'User management with roles & permissions' },
  { Icon: Building2, text: 'Multi-organization support' },
  { Icon: Shield, text: 'Granular role-based access control' },
  { Icon: Zap, text: 'Module & action-level scoping' },
]

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen">
      {/* Left branding panel */}
      <div className="relative hidden w-[480px] shrink-0 overflow-hidden bg-primary-800 lg:flex lg:flex-col lg:justify-between">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary-600/40 via-transparent to-transparent" />
        <div className="absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-primary-500/20 blur-3xl" />
        <div className="absolute -right-16 top-1/3 h-48 w-48 rounded-full bg-tertiary-500/10 blur-2xl" />

        <div className="relative z-10 flex flex-col justify-between h-full px-10 py-12">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm">
                <span className="text-lg font-bold text-white">M</span>
              </div>
              <span className="text-xl font-semibold text-white">Membership</span>
            </div>
          </div>

          <div className="space-y-8">
            <div>
              <h2 className="text-2xl font-bold leading-tight text-white">
                Manage your organization
                <br />
                with confidence
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-primary-200">
                A complete membership management platform with enterprise-grade
                security and intuitive controls.
              </p>
            </div>

            <div className="space-y-4">
              {features.map(({ Icon, text }) => (
                <div key={text} className="flex items-center gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10">
                    <Icon size={16} className="text-primary-200" />
                  </div>
                  <span className="text-sm text-primary-100">{text}</span>
                </div>
              ))}
            </div>
          </div>

          <p className="text-xs text-primary-400">
            Membership Management SaaS
          </p>
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex flex-1 flex-col items-center justify-center bg-surface px-4 py-12 sm:px-8">
        <div className="w-full max-w-[420px]">
          {children}
        </div>
      </div>
    </div>
  )
}
