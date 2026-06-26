import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Loader2, X, Plus } from 'lucide-react'
import { supabase } from '../lib/supabase'
import CoverImageUpload from '../components/CoverImageUpload'
import RichTextEditor from '../components/RichTextEditor'

function ArticleEditor() {
  const { id } = useParams()
  const isEditing = Boolean(id)
  const navigate = useNavigate()

  const [loading, setLoading] = useState(isEditing)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [categories, setCategories] = useState([])

  const [title, setTitle] = useState('')
  const [titleBn, setTitleBn] = useState('')
  const [slug, setSlug] = useState('')
  const [slugEdited, setSlugEdited] = useState(false)
  const [excerpt, setExcerpt] = useState('')
  const [content, setContent] = useState('')
  const [coverImage, setCoverImage] = useState({ url: '', publicId: '' })
  const [categoryId, setCategoryId] = useState('')
  const [author, setAuthor] = useState('')
  const [featured, setFeatured] = useState(false)
  const [featuredOrder, setFeaturedOrder] = useState(null)
  const [featuredArticles, setFeaturedArticles] = useState([])
  const [showFeaturedModal, setShowFeaturedModal] = useState(false)
  const [allTags, setAllTags] = useState([])
  const [selectedTags, setSelectedTags] = useState([])
  const [newTagInput, setNewTagInput] = useState('')

  const slugify = (text) =>
    text
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-')

  useEffect(() => {
    const fetchCategories = async () => {
      const { data } = await supabase.from('categories').select('*').order('name')
      if (data) setCategories(data)
    }
    fetchCategories()

    const fetchTags = async () => {
      const { data } = await supabase.from('tags').select('*').order('name')
      if (data) setAllTags(data)
    }
    fetchTags()
  }, [])

  useEffect(() => {
    if (!isEditing) return

    const fetchArticle = async () => {
      const { data, error } = await supabase
        .from('articles')
        .select('*')
        .eq('id', id)
        .single()

      if (error || !data) {
        setError('Article not found')
        setLoading(false)
        return
      }

      setTitle(data.title || '')
      setTitleBn(data.title_bn || '')
      setSlug(data.slug || '')
      setSlugEdited(true)
      setExcerpt(data.excerpt || '')
      setContent(data.content || '')
      setCoverImage({ url: data.cover_image_url || '', publicId: data.cover_image_key || '' })
      setCategoryId(data.category_id || '')
      setAuthor(data.author || '')
      setFeatured(data.featured || false)
      setFeaturedOrder(data.featured_order || null)

      const { data: tagLinks } = await supabase
        .from('article_tags')
        .select('tag_id')
        .eq('article_id', id)
      if (tagLinks) setSelectedTags(tagLinks.map((t) => t.tag_id))

      setLoading(false)
    }

    fetchArticle()
  }, [id, isEditing])

  const handleTitleChange = (value) => {
    setTitle(value)
    if (!slugEdited) {
      setSlug(slugify(value))
    }
  }

  const toggleTag = (tagId) => {
    setSelectedTags((prev) =>
      prev.includes(tagId) ? prev.filter((t) => t !== tagId) : [...prev, tagId]
    )
  }

  const handleQuickAddTag = async () => {
    const name = newTagInput.trim()
    if (!name) return

    const slug = name.toLowerCase().trim().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-')

    const { data, error } = await supabase
      .from('tags')
      .insert({ name, slug })
      .select()
      .single()

    if (!error && data) {
      setAllTags((prev) => [...prev, data])
      setSelectedTags((prev) => [...prev, data.id])
      setNewTagInput('')
    }
  }

  const handleFeaturedToggle = async (checked) => {
    if (!checked) {
      setFeatured(false)
      setFeaturedOrder(null)
      return
    }

    // Fetch current featured articles
    const { data } = await supabase
      .from('articles')
      .select('id, title, title_bn, featured_order')
      .eq('featured', true)
      .order('featured_order', { ascending: true })

    const others = (data || []).filter((a) => a.id !== id)

    if (others.length >= 10) {
      setFeaturedArticles(others)
      setShowFeaturedModal(true)
      return
    }

    // Assign next featured_order
    const maxOrder = others.length > 0 ? Math.max(...others.map((a) => a.featured_order || 0)) : 0
    setFeaturedOrder(maxOrder + 1)
    setFeatured(true)
  }

  const handleUnmarkFeatured = async (articleId) => {
    await supabase.from('articles').update({ featured: false, featured_order: null }).eq('id', articleId)
    setFeaturedArticles((prev) => prev.filter((a) => a.id !== articleId))
  }

  const handleConfirmFeaturedAfterUnmark = async () => {
    const remaining = featuredArticles
    if (remaining.length >= 10) return // still full

    const maxOrder = remaining.length > 0 ? Math.max(...remaining.map((a) => a.featured_order || 0)) : 0
    setFeaturedOrder(maxOrder + 1)
    setFeatured(true)
    setShowFeaturedModal(false)
  }

  const handleSave = async (status) => {
    if (!title.trim()) {
      setError('Title is required')
      return
    }
    if (!content.trim() || content === '<p></p>') {
      setError('Article content cannot be empty')
      return
    }

    setSaving(true)
    setError('')

    const payload = {
      title: title.trim(),
      title_bn: titleBn.trim() || null,
      slug: slugify(slug),
      excerpt: excerpt.trim() || null,
      content,
      cover_image_url: coverImage.url || null,
      cover_image_key: coverImage.publicId || null,
      category_id: categoryId || null,
      author: author.trim() || null,
      featured,
      featured_order: featured ? featuredOrder : null,
      status,
      published_at: status === 'published' ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    }

    let result
    let articleId = id

    if (isEditing) {
      result = await supabase.from('articles').update(payload).eq('id', id)
    } else {
      result = await supabase.from('articles').insert(payload).select().single()
      if (result.data) articleId = result.data.id
    }

    if (result.error) {
      setSaving(false)
      setError(
        result.error.code === '23505'
          ? 'This slug is already in use, please change it'
          : 'Failed to save article'
      )
      return
    }

    // Sync tags
    await supabase.from('article_tags').delete().eq('article_id', articleId)
    if (selectedTags.length > 0) {
      await supabase.from('article_tags').insert(
        selectedTags.map((tagId) => ({ article_id: articleId, tag_id: tagId }))
      )
    }

    setSaving(false)
    navigate('/articles')
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 size={24} className="animate-spin text-gray-400" />
      </div>
    )
  }

  return (
    <>
      {/* Featured limit modal */}
      {showFeaturedModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="bg-white dark:bg-zinc-900 rounded-xl shadow-xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-gray-900 dark:text-white">Featured Limit Reached</h2>
              <button onClick={() => setShowFeaturedModal(false)}>
                <X size={18} className="text-gray-400 hover:text-gray-600 dark:hover:text-white" />
              </button>
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
              You already have 10 featured articles. Unmark one to feature this article.
            </p>
            <div className="space-y-2 max-h-64 overflow-y-auto mb-4">
              {featuredArticles.map((a) => (
                <div key={a.id} className="flex items-center justify-between gap-3 bg-gray-50 dark:bg-zinc-800 rounded-md px-3 py-2">
                  <span className="text-sm text-gray-800 dark:text-gray-200 line-clamp-1">
                    {a.title_bn || a.title}
                  </span>
                  <button
                    onClick={() => handleUnmarkFeatured(a.id)}
                    className="shrink-0 text-xs text-red-600 hover:text-red-700 dark:text-red-400 font-medium"
                  >
                    Unmark
                  </button>
                </div>
              ))}
            </div>
            {featuredArticles.length < 10 && (
              <button
                onClick={handleConfirmFeaturedAfterUnmark}
                className="w-full py-2 bg-red-700 hover:bg-red-600 text-white text-sm font-medium rounded-md transition"
              >
                Feature This Article Now
              </button>
            )}
          </div>
        </div>
      )}

      <div className="max-w-3xl">
        <button
          onClick={() => navigate('/articles')}
          className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 mb-4"
        >
          <ArrowLeft size={16} />
          Back to Articles
        </button>

        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
          {isEditing ? 'Edit Article' : 'New Article'}
        </h1>

        {error && (
          <div className="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 text-sm rounded-md px-3 py-2 mb-4">
            {error}
          </div>
        )}

        <div className="space-y-5">
          <CoverImageUpload value={coverImage} onChange={setCoverImage} />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-700 dark:text-gray-300 mb-1">Title (English)</label>
              <input
                type="text"
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                className="w-full bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-md px-3 py-2 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
                placeholder="Article title"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-700 dark:text-gray-300 mb-1">Title (Bangla)</label>
              <input
                type="text"
                value={titleBn}
                onChange={(e) => setTitleBn(e.target.value)}
                className="w-full bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-md px-3 py-2 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
                placeholder="শিরোনাম"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm text-gray-700 dark:text-gray-300 mb-1">Slug (URL)</label>
            <input
              type="text"
              value={slug}
              onChange={(e) => {
                setSlugEdited(true)
                setSlug(e.target.value)
              }}
              className="w-full bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-md px-3 py-2 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
              placeholder="article-url-slug"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-700 dark:text-gray-300 mb-1">Category</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-md px-3 py-2 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
              >
                <option value="">Uncategorized</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-700 dark:text-gray-300 mb-1">Author</label>
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="w-full bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-md px-3 py-2 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
                placeholder="Reporter name"
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 cursor-pointer w-fit">
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => handleFeaturedToggle(e.target.checked)}
              className="w-4 h-4 rounded border-gray-300 dark:border-zinc-600 text-red-700 focus:ring-red-600"
            />
            <span className="text-sm text-gray-700 dark:text-gray-300">
              Feature this article on homepage
            </span>
          </label>

          <div>
            <label className="block text-sm text-gray-700 dark:text-gray-300 mb-1">Excerpt</label>
            <textarea
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              rows={2}
              className="w-full bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-md px-3 py-2 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
              placeholder="Short summary shown on the homepage"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-700 dark:text-gray-300 mb-2">Tags</label>
            <div className="flex flex-wrap gap-2 mb-3">
              {allTags.map((tag) => (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => toggleTag(tag.id)}
                  className={`px-3 py-1.5 rounded-full text-sm transition ${
                    selectedTags.includes(tag.id)
                      ? 'bg-red-700 text-white'
                      : 'bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-zinc-700'
                  }`}
                >
                  {tag.name_bn || tag.name}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newTagInput}
                onChange={(e) => setNewTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    handleQuickAddTag()
                  }
                }}
                placeholder="Quick add a new tag..."
                className="flex-1 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-md px-3 py-2 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
              />
              <button
                type="button"
                onClick={handleQuickAddTag}
                className="flex items-center gap-1.5 px-3 py-2 bg-gray-100 dark:bg-zinc-800 hover:bg-gray-200 dark:hover:bg-zinc-700 text-gray-700 dark:text-gray-200 text-sm rounded-md transition"
              >
                <Plus size={14} /> Add
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm text-gray-700 dark:text-gray-300 mb-1">Content</label>
            <RichTextEditor content={content} onChange={setContent} />
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              onClick={() => handleSave('draft')}
              disabled={saving}
              className="px-4 py-2 rounded-md text-sm font-medium border border-gray-300 dark:border-zinc-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-zinc-800 disabled:opacity-50 transition"
            >
              {saving ? 'Saving...' : 'Save as Draft'}
            </button>
            <button
              onClick={() => handleSave('published')}
              disabled={saving}
              className="px-4 py-2 rounded-md text-sm font-medium bg-red-700 hover:bg-red-600 text-white disabled:opacity-50 transition"
            >
              {saving ? 'Publishing...' : 'Publish'}
            </button>
          </div>
        </div>
      </div>
    </>
  )
}

export default ArticleEditor