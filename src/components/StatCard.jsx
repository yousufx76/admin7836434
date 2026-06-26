function StatCard({ label, value, icon: Icon, accent, onClick }) {
    return (
      <button
        onClick={onClick}
        className="text-left bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-lg p-4 hover:border-red-300 dark:hover:border-red-800 hover:shadow-sm transition group"
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400">{label}</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{value}</p>
          </div>
          <div className={`p-2 rounded-md ${accent}`}>
            <Icon size={18} />
          </div>
        </div>
        <p className="text-xs text-gray-400 dark:text-gray-500 mt-3 group-hover:text-red-600 dark:group-hover:text-red-400 transition">
          Click for details →
        </p>
      </button>
    )
  }
  
  export default StatCard