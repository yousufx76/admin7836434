import { useEffect, useState } from 'react'
import { Plus, Trash2, X, Megaphone, Power } from 'lucide-react'
import { supabase } from '../lib/supabase'
import CoverImageUpload from '../components/CoverImageUpload'

const deleteFromCloudinary = async (publicId) => {
  if (!publicId) return
  try {
    await fetch('https://lrwszbllavvelcnnboft.supabase.co/functions/v1/delete-image', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer sb_publishable_TcL8N7bxH-HHGPQVEmwm0Q_I4M3CFT6`,
      },
      body: JSON.stringify({ publicId }),
    })
  } catch (e) {
    console.error('Cloudinary delete failed', e)
  }
}

const PLACEMENTS = [
  { value: 'homepage_top', label: 'Homepage — Top (below ticker)' },
  { value: 'homepage_middle', label: 'Homepage — Middle (in grid)' },
  { value: 'article_inline', label: 'Article — Inside content' },
  { value: 'sidebar', label: 'Sidebar — All pages' },
]

function Ads() {
  const [ads, setAds] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [deletingId, setDeletingId] = useState(null)

  const [name, setName] = useState('')
  const [placement, setPlacement] = useState('homepage_top')
  const [type, setType] = useState('image')
  const [image, setImage] = useState({ url: '', publicId: '' })
  const [linkUrl, setLinkUrl] = useState('')
  const [htmlCode, setHtmlCode] = useState('')

  const fetchAds = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('ad_slots')
      .select('*')
      .order('created_at', { ascending: false })
    if (!error) setAds(data)
    setLoading(false)
  }

  useEffect(() => {
    fetchAds()
  }, [])

  const resetForm = () => {
    setName('')
    setPlacement('homepage_top')
    setType('image')
    setImage({ url: '', publicId: '' })
    setLinkUrl('')
    setHtmlCode('')
    setShowForm(false)
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')

    if (type === 'image' && !image.url) {
      setError('Please upload an ad image')
      setSaving(false)
      return
    }
    if (type === 'html' && !htmlCode.trim()) {
      setError('Please paste the ad HTML/JS code')
      setSaving(false)
      return
    }

    const { error } = await supabase.from('ad_slots').insert({
      name,
      placement,
      type,
      image_url: type === 'image' ? image.url : null,
      image_key: type === 'image' ? image.publicId : null,
      link_url: type === 'image' ? linkUrl : null,
      html_code: type === 'html' ? htmlCode : null,
      active: true,
    })

    setSaving(false)

    if (error) {
      setError('Failed to create ad')
    } else {
      resetForm()
      fetchAds()
    }
  }

  const toggleActive = async (ad) => {
    await supabase.from('ad_slots').update({ active: !ad.active }).eq('id', ad.id)
    fetchAds()
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this ad?')) return
    setDeletingId(id)
    const ad = ads.find((a) => a.id === id)
    if (ad?.image_key) await deleteFromCloudinary(ad.image_key)
    const { error } = await supabase.from('ad_slots').delete().eq('id', id)
    setDeletingId(null)
    if (!error) fetchAds()
  }

  const placementLabel = (value) => PLACEMENTS.find((p) => p.value === value)?.label || value

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Ads</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">Manage ad banners across the site</p>
        </div>
        <button
          onClick={() => {
            resetForm()
            setShowForm(true)
          }}
          className="flex items-center gap-2 bg-red-700 hover:bg-red-600 text-white text-sm font-medium px-4 py-2 rounded-md transition"
        >
          <Plus size={16} />
          New Ad
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-lg p-5 mb-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-gray-900 dark:text-white">New Ad</h2>
            <button type="button" onClick={resetForm} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
              <X size={18} />
            </button>
          </div>

          {error && (
            <div className="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 text-sm rounded-md px-3 py-2">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm text-gray-700 dark:text-gray-300 mb-1">Ad Name (for your reference)</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder="e.g. Client X Banner - June"
              className="w-full bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-md px-3 py-2 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-700 dark:text-gray-300 mb-1">Where should it show?</label>
            <select
              value={placement}
              onChange={(e) => setPlacement(e.target.value)}
              className="w-full bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-md px-3 py-2 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
            >
              {PLACEMENTS.map((p) => (
                <option key={p.value} value={p.value}>{p.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm text-gray-700 dark:text-gray-300 mb-2">Ad Type</label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setType('image')}
                className={`flex-1 px-4 py-2 rounded-md text-sm font-medium transition ${
                  type === 'image' ? 'bg-red-700 text-white' : 'bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-gray-300'
                }`}
              >
                Image + Link
              </button>
              <button
                type="button"
                onClick={() => setType('html')}
                className={`flex-1 px-4 py-2 rounded-md text-sm font-medium transition ${
                  type === 'html' ? 'bg-red-700 text-white' : 'bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-gray-300'
                }`}
              >
                HTML / AdSense Code
              </button>
            </div>
          </div>

          {type === 'image' ? (
            <>
              <CoverImageUpload value={image} onChange={setImage} />
              <div>
                <label className="block text-sm text-gray-700 dark:text-gray-300 mb-1">Link URL (where it goes when clicked)</label>
                <input
                  type="text"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-md px-3 py-2 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
                />
              </div>
            </>
          ) : (
            <div>
              <label className="block text-sm text-gray-700 dark:text-gray-300 mb-1">Paste HTML/JS code (e.g. AdSense unit)</label>
              <textarea
                value={htmlCode}
                onChange={(e) => setHtmlCode(e.target.value)}
                rows={6}
                placeholder="<script>...</script> or <ins class='adsbygoogle'...></ins>"
                className="w-full bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-md px-3 py-2 text-gray-900 dark:text-white text-sm font-mono focus:outline-none focus:ring-2 focus:ring-red-600"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="bg-red-700 hover:bg-red-600 disabled:opacity-50 text-white text-sm font-medium px-4 py-2 rounded-md transition"
          >
            {saving ? 'Saving...' : 'Create Ad'}
          </button>
        </form>
      )}

      <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-lg overflow-hidden">
        {loading ? (
          <p className="p-5 text-sm text-gray-500 dark:text-gray-400">Loading...</p>
        ) : ads.length === 0 ? (
          <div className="p-10 text-center">
            <Megaphone size={32} className="mx-auto text-gray-300 dark:text-zinc-700 mb-3" />
            <p className="text-sm text-gray-500 dark:text-gray-400">No ads yet</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-zinc-800">
            {ads.map((ad) => (
              <div key={ad.id} className="p-4 flex items-center gap-4">
                {ad.type === 'image' && ad.image_url && (
                  <img src={ad.image_url} alt={ad.name} className="w-20 h-12 object-cover rounded-md border border-gray-200 dark:border-zinc-700 shrink-0" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-gray-900 dark:text-white">{ad.name}</p>
                  <p className="text-xs text-gray-400 dark:text-gray-500">
                    {placementLabel(ad.placement)} · {ad.type === 'image' ? 'Image' : 'HTML Code'}
                  </p>
                </div>
                <button
                  onClick={() => toggleActive(ad)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition ${
                    ad.active
                      ? 'bg-green-50 dark:bg-green-950 text-green-700 dark:text-green-400'
                      : 'bg-gray-100 dark:bg-zinc-800 text-gray-500 dark:text-gray-400'
                  }`}
                >
                  <Power size={11} />
                  {ad.active ? 'Active' : 'Off'}
                </button>
                <button
                  onClick={() => handleDelete(ad.id)}
                  disabled={deletingId === ad.id}
                  className="p-1.5 text-gray-400 hover:text-red-700 dark:hover:text-red-400 disabled:opacity-50"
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

export default Ads