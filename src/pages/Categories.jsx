import { useEffect, useState } from 'react'
import { Plus, Trash2, Pencil, X } from 'lucide-react'
import { supabase } from '../lib/supabase'

function Categories() {
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [name, setName] = useState('')
  const [nameBn, setNameBn] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const fetchCategories = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .order('created_at', { ascending: false })

    if (!error) setCategories(data)
    setLoading(false)
  }

  useEffect(() => {
    fetchCategories()
  }, [])

  const slugify = (text) =>
    text
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-')

  const resetForm = () => {
    setName('')
    setNameBn('')
    setEditingId(null)
    setShowForm(false)
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')

    const slug = slugify(name)

    if (editingId) {
      const { error } = await supabase
        .from('categories')
        .update({ name, name_bn: nameBn, slug })
        .eq('id', editingId)

      if (error) {
        setError('Failed to update category')
      } else {
        resetForm()
        fetchCategories()
      }
    } else {
      const { error } = await supabase
        .from('categories')
        .insert({ name, name_bn: nameBn, slug })

      if (error) {
        setError('Failed to create category — slug might already exist')
      } else {
        resetForm()
        fetchCategories()
      }
    }

    setSaving(false)
  }

  const handleEdit = (cat) => {
    setEditingId(cat.id)
    setName(cat.name)
    setNameBn(cat.name_bn || '')
    setShowForm(true)
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this category? Articles in it will become uncategorized.')) return

    const { error } = await supabase.from('categories').delete().eq('id', id)
    if (!error) fetchCategories()
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Categories</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">Manage news categories</p>
        </div>
        <button
          onClick={() => {
            resetForm()
            setShowForm(true)
          }}
          className="flex items-center gap-2 bg-red-700 hover:bg-red-600 text-white text-sm font-medium px-4 py-2 rounded-md transition"
        >
          <Plus size={16} />
          New Category
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-lg p-5 mb-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-gray-900 dark:text-white">
              {editingId ? 'Edit Category' : 'New Category'}
            </h2>
            <button type="button" onClick={resetForm} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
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
                placeholder="Politics"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-700 dark:text-gray-300 mb-1">Name (Bangla)</label>
              <input
                type="text"
                value={nameBn}
                onChange={(e) => setNameBn(e.target.value)}
                className="w-full bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-md px-3 py-2 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
                placeholder="রাজনীতি"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="bg-red-700 hover:bg-red-600 disabled:opacity-50 text-white text-sm font-medium px-4 py-2 rounded-md transition"
          >
            {saving ? 'Saving...' : editingId ? 'Update Category' : 'Create Category'}
          </button>
        </form>
      )}

      <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-lg overflow-hidden">
        {loading ? (
          <p className="p-5 text-sm text-gray-500 dark:text-gray-400">Loading...</p>
        ) : categories.length === 0 ? (
          <p className="p-5 text-sm text-gray-500 dark:text-gray-400">No categories yet. Create one to get started.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 dark:border-zinc-800 text-left text-gray-500 dark:text-gray-400">
                <th className="px-5 py-3 font-medium">Name</th>
                <th className="px-5 py-3 font-medium hidden md:table-cell">Bangla</th>
                <th className="px-5 py-3 font-medium hidden md:table-cell">Slug</th>
                <th className="px-5 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((cat) => (
                <tr key={cat.id} className="border-b border-gray-100 dark:border-zinc-800 last:border-0">
                  <td className="px-5 py-3 text-gray-900 dark:text-white">{cat.name}</td>
                  <td className="px-5 py-3 text-gray-600 dark:text-gray-300 hidden md:table-cell">{cat.name_bn || '—'}</td>
                  <td className="px-5 py-3 text-gray-400 dark:text-gray-500 hidden md:table-cell">{cat.slug}</td>
                  <td className="px-5 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => handleEdit(cat)}
                        className="p-1.5 text-gray-500 hover:text-red-700 dark:text-gray-400 dark:hover:text-red-400"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        onClick={() => handleDelete(cat.id)}
                        className="p-1.5 text-gray-500 hover:text-red-700 dark:text-gray-400 dark:hover:text-red-400"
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

export default Categories