import { useEffect, useState } from 'react'
import { Trash2, MessageSquare } from 'lucide-react'
import { supabase } from '../lib/supabase'

function Comments() {
  const [comments, setComments] = useState([])
  const [loading, setLoading] = useState(true)
  const [deletingId, setDeletingId] = useState(null)

  const fetchComments = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('comments')
      .select('*, articles(title)')
      .order('created_at', { ascending: false })

    if (!error) setComments(data)
    setLoading(false)
  }

  useEffect(() => {
    fetchComments()
  }, [])

  const handleDelete = async (id) => {
    if (!confirm('Delete this comment?')) return
    setDeletingId(id)

    const { error } = await supabase.from('comments').delete().eq('id', id)

    setDeletingId(null)
    if (!error) fetchComments()
  }

  const timeAgo = (dateStr) => {
    const seconds = Math.floor((new Date() - new Date(dateStr)) / 1000)
    if (seconds < 60) return 'just now'
    const minutes = Math.floor(seconds / 60)
    if (minutes < 60) return `${minutes}m ago`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours}h ago`
    const days = Math.floor(hours / 24)
    return `${days}d ago`
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Comments</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          {comments.length} comment{comments.length !== 1 ? 's' : ''} across all articles
        </p>
      </div>

      <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-lg overflow-hidden">
        {loading ? (
          <p className="p-5 text-sm text-gray-500 dark:text-gray-400">Loading...</p>
        ) : comments.length === 0 ? (
          <div className="p-10 text-center">
            <MessageSquare size={32} className="mx-auto text-gray-300 dark:text-zinc-700 mb-3" />
            <p className="text-sm text-gray-500 dark:text-gray-400">No comments yet</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-zinc-800">
            {comments.map((c) => (
              <div key={c.id} className="p-4 flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-gray-900 dark:text-white">{c.name}</span>
                    <span className="text-xs text-gray-400 dark:text-gray-500">{timeAgo(c.created_at)}</span>
                  </div>
                  <p className="text-sm text-gray-700 dark:text-gray-300 mt-1">{c.comment}</p>
                  <p className="text-xs text-gray-400 dark:text-gray-500 mt-1.5">
                    on "{c.articles?.title || 'Unknown article'}"
                  </p>
                </div>
                <button
                  onClick={() => handleDelete(c.id)}
                  disabled={deletingId === c.id}
                  className="p-1.5 text-gray-400 hover:text-red-700 dark:hover:text-red-400 disabled:opacity-50 shrink-0"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default Comments