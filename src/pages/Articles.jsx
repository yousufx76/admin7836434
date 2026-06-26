import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Pencil, Trash2, Eye, FileText } from 'lucide-react'
import { supabase } from '../lib/supabase'

function Articles() {
  const [articles, setArticles] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [deletingId, setDeletingId] = useState(null)

  const fetchArticles = async () => {
    setLoading(true)
    let query = supabase
      .from('articles')
      .select('*, categories(name)')
      .order('created_at', { ascending: false })

    if (filter !== 'all') {
      query = query.eq('status', filter)
    }

    const { data, error } = await query
    if (!error) setArticles(data)
    setLoading(false)
  }

  useEffect(() => {
    fetchArticles()
  }, [filter])

  const handleDelete = async (article) => {
    if (!confirm(`Delete "${article.title}"? This also removes its images.`)) return

    setDeletingId(article.id)

    // Delete image from Cloudinary via Edge Function (if it has one)
    if (article.cover_image_key) {
      try {
        await supabase.functions.invoke('delete-image', {
          body: { publicId: article.cover_image_key },
        })
      } catch (err) {
        console.error('Image deletion failed, proceeding with article deletion:', err)
      }
    }

    const { error } = await supabase.from('articles').delete().eq('id', article.id)

    setDeletingId(null)

    if (!error) {
      fetchArticles()
    } else {
      alert('Failed to delete article')
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Articles</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">Manage your news articles</p>
        </div>
        <Link
          to="/articles/new"
          className="flex items-center gap-2 bg-red-700 hover:bg-red-600 text-white text-sm font-medium px-4 py-2 rounded-md transition"
        >
          <Plus size={16} />
          New Article
        </Link>
      </div>

      <div className="flex gap-2 mb-4">
        {['all', 'published', 'draft'].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition capitalize ${
              filter === f
                ? 'bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-400'
                : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-zinc-900'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-lg overflow-hidden">
        {loading ? (
          <p className="p-5 text-sm text-gray-500 dark:text-gray-400">Loading...</p>
        ) : articles.length === 0 ? (
          <div className="p-10 text-center">
            <FileText size={32} className="mx-auto text-gray-300 dark:text-zinc-700 mb-3" />
            <p className="text-sm text-gray-500 dark:text-gray-400">No articles yet</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 dark:border-zinc-800 text-left text-gray-500 dark:text-gray-400">
                <th className="px-5 py-3 font-medium">Title</th>
                <th className="px-5 py-3 font-medium hidden md:table-cell">Category</th>
                <th className="px-5 py-3 font-medium hidden md:table-cell">Status</th>
                <th className="px-5 py-3 font-medium hidden lg:table-cell">Views</th>
                <th className="px-5 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {articles.map((article) => (
                <tr key={article.id} className="border-b border-gray-100 dark:border-zinc-800 last:border-0">
                  <td className="px-5 py-3 text-gray-900 dark:text-white max-w-xs truncate">
                    {article.title}
                  </td>
                  <td className="px-5 py-3 text-gray-600 dark:text-gray-300 hidden md:table-cell">
                    {article.categories?.name || '—'}
                  </td>
                  <td className="px-5 py-3 hidden md:table-cell">
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                        article.status === 'published'
                          ? 'bg-green-50 dark:bg-green-950 text-green-700 dark:text-green-400'
                          : 'bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-gray-400'
                      }`}
                    >
                      {article.status}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-gray-500 dark:text-gray-400 hidden lg:table-cell">
                    <div className="flex items-center gap-1">
                      <Eye size={13} />
                      {article.views || 0}
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <Link
                        to={`/articles/${article.id}/edit`}
                        className="p-1.5 text-gray-500 hover:text-red-700 dark:text-gray-400 dark:hover:text-red-400"
                      >
                        <Pencil size={15} />
                      </Link>
                      <button
                        onClick={() => handleDelete(article)}
                        disabled={deletingId === article.id}
                        className="p-1.5 text-gray-500 hover:text-red-700 dark:text-gray-400 dark:hover:text-red-400 disabled:opacity-50"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

export default Articles