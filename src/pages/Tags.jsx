import { useEffect, useState } from 'react'
import { Plus, Trash2, X, Tag as TagIcon } from 'lucide-react'
import { supabase } from '../lib/supabase'

function Tags() {
  const [tags, setTags] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [name, setName] = useState('')
  const [nameBn, setNameBn] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [deletingId, setDeletingId] = useState(null)

  const fetchTags = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('tags')
      .select('*')
      .order('created_at', { ascending: false })

    if (!error) setTags(data)
    setLoading(false)
  }

  useEffect(() => {
    fetchTags()
  }, [])

  const slugify = (text) =>
    text
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')

    const { error } = await supabase
      .from('tags')
      .insert({ name, name_bn: nameBn, slug: slugify(name) })

    setSaving(false)

    if (error) {
      setError('Failed to create tag — it might already exist')
    } else {
      setName('')
      setNameBn('')
      setShowForm(false)
      fetchTags()
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this tag? It will be removed from all articles.')) return

    setDeletingId(id)
    const { error } = await supabase.from('tags').delete().eq('id', id)
    setDeletingId(null)

    if (!error) fetchTags()
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Tags</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">Connect related articles across categories</p>
        </div>
        <button
          onClick={() => {
            setShowForm(true)
            setError('')
          }}
          className="flex items-center gap-2 bg-red-700 hover:bg-red-600 text-white text-sm font-medium px-4 py-2 rounded-md transition"
        >
          <Plus size={16} />
          New Tag
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-lg p-5 mb-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-gray-900 dark:text-white">New Tag</h2>
            <button type="button" onClick={() => setShowForm(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
              <X size={18} />
            </button>
          </div>

          {error && (
            <div className="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 text-sm rounded-md px-3 py-2">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-700 dark:text-gray-300 mb-1">Name (English)</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-md px-3 py-2 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
                placeholder="Padma Bridge"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-700 dark:text-gray-300 mb-1">Name (Bangla)</label>
              <input
                type="text"
                value={nameBn}
                onChange={(e) => setNameBn(e.target.value)}
                className="w-full bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-md px-3 py-2 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
                placeholder="পদ্মা সেতু"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="bg-red-700 hover:bg-red-600 disabled:opacity-50 text-white text-sm font-medium px-4 py-2 rounded-md transition"
          >
            {saving ? 'Saving...' : 'Create Tag'}
          </button>
        </form>
      )}

      <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-lg p-5">
        {loading ? (
          <p className="text-sm text-gray-500 dark:text-gray-400">Loading...</p>
        ) : tags.length === 0 ? (
          <div className="text-center py-8">
            <TagIcon size={28} className="mx-auto text-gray-300 dark:text-zinc-700 mb-2" />
            <p className="text-sm text-gray-500 dark:text-gray-400">No tags yet</p>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => (
              <span
                key={tag.id}
                className="flex items-center gap-2 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-full pl-3 pr-2 py-1.5 text-sm text-gray-700 dark:text-gray-200"
              >
                {tag.name_bn || tag.name}
                <button
                  onClick={() => handleDelete(tag.id)}
                  disabled={deletingId === tag.id}
                  className="text-gray-400 hover:text-red-700 dark:hover:text-red-400 disabled:opacity-50"
                >
                  <Trash2 size={13} />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default Tags