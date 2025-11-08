export function Header() {
  return (
    <header className="bg-neutral-900/80 backdrop-blur-xl border-b-2 border-neutral-700 px-6 py-4">
      <div className="flex justify-between items-center">
        <div className="flex-1">
          <input
            type="text"
            placeholder="Search wallets, transactions..."
            className="w-96 px-4 py-3 bg-white/5 backdrop-blur-xl border-2 border-neutral-600 rounded-lg text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-cyan-500/30 focus:border-cyan-400 hover:border-neutral-500 transition-all duration-300"
          />
        </div>
        <div className="flex items-center space-x-4">
          <button className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 shadow-sm hover:shadow-md transition-all duration-200 active:scale-[0.98]">
            Run Reconciliation
          </button>
          <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-cyan-500 rounded-full" />
        </div>
      </div>
    </header>
  )
}
