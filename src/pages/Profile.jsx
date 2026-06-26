import { useEffect, useState } from 'react'
import { Loader2, CheckCircle2 } from 'lucide-react'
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

function Profile() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [settingsId, setSettingsId] = useState(null)

  const [form, setForm] = useState({
    reporter_name: '',
    reporter_title: '',
    reporter_photo_url: '',
    reporter_photo_key: '',
    reporter_bio: '',
    reporter_whatsapp: '',
    reporter_phone: '',
    reporter_email: '',
    reporter_facebook: '',
    site_facebook: '',
    site_youtube: '',
    site_whatsapp: '',
    site_instagram: '',
    site_tiktok: '',
  })

  useEffect(() => {
    const fetchSettings = async () => {
      const { data } = await supabase.from('site_settings').select('*').limit(1).single()
      if (data) {
        setSettingsId(data.id)
        setForm({
          reporter_name: data.reporter_name || '',
          reporter_title: data.reporter_title || '',
          reporter_photo_url: data.reporter_photo_url || '',
          reporter_photo_key: data.reporter_photo_key || '',
          reporter_bio: data.reporter_bio || '',
          reporter_whatsapp: data.reporter_whatsapp || '',
          reporter_phone: data.reporter_phone || '',
          reporter_email: data.reporter_email || '',
          reporter_facebook: data.reporter_facebook || '',
          site_facebook: data.site_facebook || '',
          site_youtube: data.site_youtube || '',
          site_whatsapp: data.site_whatsapp || '',
          site_instagram: data.site_instagram || '',
          site_tiktok: data.site_tiktok || '',
        })
      }
      setLoading(false)
    }
    fetchSettings()
  }, [])

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    setSaved(false)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)

    const { error } = await supabase
      .from('site_settings')
      .update({ ...form, updated_at: new Date().toISOString() })
      .eq('id', settingsId)

    setSaving(false)
    if (!error) {
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 size={24} className="animate-spin text-gray-400" />
      </div>
    )
  }

  const Field = ({ label, field, placeholder, type = 'text' }) => (
    <div>
      <label className="block text-sm text-gray-700 dark:text-gray-300 mb-1">{label}</label>
      <input
        type={type}
        value={form[field]}
        onChange={(e) => handleChange(field, e.target.value)}
        placeholder={placeholder}
        className="w-full bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-md px-3 py-2 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
      />
    </div>
  )

  return (
    <div className="max-w-2xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">My Profile</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          This appears on your public "About / Contact" page. Leave fields blank to hide them.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Reporter info */}
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-lg p-5 space-y-4">
          <h2 className="font-semibold text-gray-900 dark:text-white text-sm">Reporter Info</h2>

          <CoverImageUpload
            value={{ url: form.reporter_photo_url, publicId: form.reporter_photo_key }}
            onChange={async (img) => {
              if (form.reporter_photo_key && img.url !== form.reporter_photo_url) {
                await deleteFromCloudinary(form.reporter_photo_key)
              }
              handleChange('reporter_photo_url', img.url)
              handleChange('reporter_photo_key', img.publicId)
            }}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Name" field="reporter_name" placeholder="Reporter's full name" />
            <Field label="Title / Role" field="reporter_title" placeholder="Senior Correspondent" />
          </div>

          <div>
            <label className="block text-sm text-gray-700 dark:text-gray-300 mb-1">Bio</label>
            <textarea
              value={form.reporter_bio}
              onChange={(e) => handleChange('reporter_bio', e.target.value)}
              rows={4}
              placeholder="Tell readers about yourself..."
              className="w-full bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-md px-3 py-2 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
            />
          </div>
        </div>

        {/* Personal contact */}
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-lg p-5 space-y-4">
          <h2 className="font-semibold text-gray-900 dark:text-white text-sm">Personal Contact (optional)</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="WhatsApp number" field="reporter_whatsapp" placeholder="+8801XXXXXXXXX" />
            <Field label="Phone number" field="reporter_phone" placeholder="+8801XXXXXXXXX" />
            <Field label="Email" field="reporter_email" placeholder="you@example.com" type="email" />
            <Field label="Personal Facebook" field="reporter_facebook" placeholder="https://facebook.com/..." />
          </div>
        </div>

        {/* Site social links */}
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-lg p-5 space-y-4">
          <h2 className="font-semibold text-gray-900 dark:text-white text-sm">Proyas TV Social Links</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Facebook Page" field="site_facebook" placeholder="https://facebook.com/proyastvbd" />
            <Field label="YouTube" field="site_youtube" placeholder="https://youtube.com/..." />
            <Field label="WhatsApp" field="site_whatsapp" placeholder="+8801XXXXXXXXX" />
            <Field label="Instagram" field="site_instagram" placeholder="https://instagram.com/..." />
            <Field label="TikTok" field="site_tiktok" placeholder="https://tiktok.com/..." />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="bg-red-700 hover:bg-red-600 disabled:opacity-50 text-white text-sm font-medium px-5 py-2 rounded-md transition"
          >
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
          {saved && (
            <span className="flex items-center gap-1.5 text-sm text-green-600 dark:text-green-400">
              <CheckCircle2 size={15} /> Saved
            </span>
          )}
        </div>
      </form>
    </div>
  )
}

export default Profile