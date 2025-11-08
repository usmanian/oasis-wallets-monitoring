import Link from 'next/link'
import {
  LayoutDashboard,
  ArrowLeftRight,
  Wallet,
  GitCompare,
  Bell,
  Upload,
  TrendingUp,
  Users
} from 'lucide-react'

const navigation = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Transactions', href: '/transactions', icon: ArrowLeftRight },
  { name: 'Wallets', href: '/wallets', icon: Wallet },
  { name: 'Player Monitoring', href: '/player-monitoring', icon: Users },
  { name: 'Reconciliation', href: '/reconciliation', icon: GitCompare },
  { name: 'Alerts', href: '/alerts', icon: Bell },
  { name: 'Upload CSV', href: '/upload', icon: Upload },
  { name: 'Analytics', href: '/analytics', icon: TrendingUp },
]

export function Sidebar() {
  return (
    <div className="w-64 bg-neutral-900/80 backdrop-blur-xl border-r-2 border-neutral-700">
      <div className="p-6">
        <h1 className="text-xl font-bold text-white">Oasis Monitor</h1>
        <p className="text-sm text-neutral-400">Wallet Monitoring</p>
      </div>
      <nav className="mt-6 px-3">
        {navigation.map((item) => {
          const Icon = item.icon
          return (
            <Link
              key={item.name}
              href={item.href}
              className="flex items-center px-3 py-2 text-neutral-300 rounded-lg hover:bg-neutral-800/50 mb-1 transition-colors duration-200"
            >
              <Icon className="mr-3 w-5 h-5" />
              <span className="font-medium">{item.name}</span>
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
