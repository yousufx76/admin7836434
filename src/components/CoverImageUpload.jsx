import { useState, useRef } from 'react'
import { Upload, X, Loader2 } from 'lucide-react'
import { uploadImage } from '../lib/cloudinary'

function CoverImageUpload({ value, onChange }) {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const fileInputRef = useRef(null)

  const handleFileSelect = async (e) => {
    const file = e.target.files[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setError('Please select an image file')
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      setError('Image must be under 10MB')
      return
    }

    setError('')
    setUploading(true)

    try {
      const result = await uploadImage(file)
      onChange({ url: result.url, publicId: result.publicId })
    } catch (err) {
      setError('Upload failed, try again')
    } finally {
      setUploading(false)
    }
  }

  const handleRemove = () => {
    onChange({ url: '', publicId: '' })
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  return (
    <div>
      <label className="block text-sm text-gray-700 dark:text-gray-300 mb-1">Cover Image</label>

      {error && (
        <div className="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 text-sm rounded-md px-3 py-2 mb-2">
          {error}
        </div>
      )}

      {value?.url ? (
        <div className="relative group">
          <img
            src={value.url}
            alt="Cover"
            className="w-full h-48 object-cover rounded-md border border-gray-200 dark:border-zinc-700"
          />
          <button
            type="button"
            onClick={handleRemove}
            className="absolute top-2 right-2 bg-black/60 hover:bg-black/80 text-white p-1.5 rounded-full transition"
          >
            <X size={16} />
          </button>
        </div>
      ) : (
        <label className="flex flex-col items-center justify-center w-full h-48 border-2 border-dashed border-gray-300 dark:border-zinc-700 rounded-md cursor-pointer hover:border-red-500 dark:hover:border-red-600 transition bg-gray-50 dark:bg-zinc-800">
          {uploading ? (
            <>
              <Loader2 size={24} className="animate-spin text-gray-400 mb-2" />
              <span className="text-sm text-gray-500 dark:text-gray-400">Uploading...</span>
            </>
          ) : (
            <>
              <Upload size={24} className="text-gray-400 mb-2" />
              <span className="text-sm text-gray-500 dark:text-gray-400">Click to upload cover image</span>
              <span className="text-xs text-gray-400 dark:text-gray-500 mt-1">JPG, PNG up to 10MB</span>
            </>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            disabled={uploading}
            className="hidden"
          />
        </label>
      )}
    </div>
  )
}

export default CoverImageUpload