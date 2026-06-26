import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  FileText, CheckCircle2, FileEdit, FolderOpen, Eye,
  Pencil, Loader2, TrendingUp, TrendingDown, Clock
} from 'lucide-react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, BarChart, Bar
} from 'recharts'
import { supabase } from '../lib/supabase'
import StatCard from '../components/StatCard'
import Modal from '../components/Modal'

const CHART_COLORS = ['#b91c1c', '#dc2626', '#f87171', '#fca5a5', '#fecaca', '#fed7d7']

function getActivityData(articles) {
  const days = []
  for (let i = 13; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    days.push({
      date: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      key: d.toISOString().split('T')[0],
      count: 0,
    })
  }

  articles.forEach((a) => {
    const key = a.created_at?.split('T')[0]
    const day = days.find((d) => d.key === key)
    if (day) day.count += 1
  })

  return days
}

function getCategoryData(articles, categories) {
  return categories
    .map((cat) => ({
      name: cat.name,
      value: articles.filter((a) => a.category_id === cat.id).length,
    }))
    .filter((c) => c.value > 0)
}

function timeAgo(dateStr) {
  if (!dateStr) return ''
  const seconds = Math.floor((new Date() - new Date(dateStr)) / 1000)
  if (seconds < 60) return 'just now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

function Dashboard() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [articles, setArticles] = useState([])
  const [categories, setCategories] = useState([])
  const [activeModal, setActiveModal] = useState(null)
  const [viewsTrend, setViewsTrend] = useState({ today: 0, yesterday: 0, spark: [] })
  const [cloudinaryUsage, setCloudinaryUsage] = useState(null)

  useEffect(() => {
    const fetchData = async () => {
      const now = new Date()
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString()
      const yesterdayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1).toISOString()

      const [articlesRes, categoriesRes, todayViewsRes, yesterdayViewsRes, sparkRes] = await Promise.all([
        supabase.from('articles').select('*, categories(name)').order('created_at', { ascending: false }),
        supabase.from('categories').select('*'),
        supabase.from('page_views').select('id', { count: 'exact', head: true }).gte('viewed_at', todayStart),
        supabase.from('page_views').select('id', { count: 'exact', head: true }).gte('viewed_at', yesterdayStart).lt('viewed_at', todayStart),
        supabase.from('page_views').select('viewed_at').gte('viewed_at', new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6).toISOString()),
      ])

      if (articlesRes.data) setArticles(articlesRes.data)
      if (categoriesRes.data) setCategories(categoriesRes.data)

      // Build 7-day spark data
      const sparkDays = []
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)
        const key = d.toISOString().split('T')[0]
        const label = d.toLocaleDateString('en-US', { weekday: 'short' })
        const count = (sparkRes.data || []).filter((v) => v.viewed_at?.startsWith(key)).length
        sparkDays.push({ label, count })
      }

      setViewsTrend({
        today: todayViewsRes.count || 0,
        yesterday: yesterdayViewsRes.count || 0,
        spark: sparkDays,
      })

      // Fetch Cloudinary usage
      try {
        const res = await fetch(
          'https://lrwszbllavvelcnnboft.supabase.co/functions/v1/cloudinary-usage',
          {
            headers: {
              Authorization: `Bearer sb_publishable_TcL8N7bxH-HHGPQVEmwm0Q_I4M3CFT6`,
            },
          }
        )
        const usage = await res.json()
        setCloudinaryUsage(usage)
      } catch (e) {
        console.error('Cloudinary usage fetch failed', e)
      }

      setLoading(false)
    }
    fetchData()
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 size={24} className="animate-spin text-gray-400" />
      </div>
    )
  }

  const published = articles.filter((a) => a.status === 'published')
  const drafts = articles.filter((a) => a.status === 'draft')
  const totalViews = articles.reduce((sum, a) => sum + (a.views || 0), 0)

  const stats = [
    { key: 'total', label: 'Total Articles', value: articles.length, icon: FileText, accent: 'bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400' },
    { key: 'published', label: 'Published', value: published.length, icon: CheckCircle2, accent: 'bg-green-50 dark:bg-green-950 text-green-600 dark:text-green-400' },
    { key: 'drafts', label: 'Drafts', value: drafts.length, icon: FileEdit, accent: 'bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400' },
    { key: 'categories', label: 'Categories', value: categories.length, icon: FolderOpen, accent: 'bg-purple-50 dark:bg-purple-950 text-purple-600 dark:text-purple-400' },
    { key: 'views', label: 'Total Views', value: totalViews.toLocaleString(), icon: Eye, accent: 'bg-red-50 dark:bg-red-950 text-red-600 dark:text-red-400' },
  ]

  const ArticleListRow = ({ article }) => (
    <button
      onClick={() => navigate(`/articles/${article.id}/edit`)}
      className="w-full flex items-center justify-between gap-3 py-2.5 px-2 rounded-md hover:bg-gray-50 dark:hover:bg-zinc-800 transition text-left"
    >
      <div className="min-w-0">
        <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{article.title}</p>
        <p className="text-xs text-gray-500 dark:text-gray-400">{article.categories?.name || 'Uncategorized'}</p>
      </div>
      <Pencil size={14} className="text-gray-400 shrink-0" />
    </button>
  )

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">Welcome back — here's how Proyas TV is doing</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-8">
        {stats.map((stat) => (
          <StatCard
            key={stat.key}
            label={stat.label}
            value={stat.value}
            icon={stat.icon}
            accent={stat.accent}
            onClick={() => setActiveModal(stat.key)}
          />
        ))}
      </div>

      {/* Modals */}
      <Modal open={activeModal === 'total'} onClose={() => setActiveModal(null)} title="All Articles">
        {articles.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-gray-400">No articles yet.</p>
        ) : (
          <div className="space-y-1">
            {articles.map((a) => <ArticleListRow key={a.id} article={a} />)}
          </div>
        )}
      </Modal>

      <Modal open={activeModal === 'published'} onClose={() => setActiveModal(null)} title="Published Articles">
        {published.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-gray-400">Nothing published yet.</p>
        ) : (
          <div className="space-y-1">
            {published.map((a) => <ArticleListRow key={a.id} article={a} />)}
          </div>
        )}
      </Modal>

      <Modal open={activeModal === 'drafts'} onClose={() => setActiveModal(null)} title="Draft Articles">
        {drafts.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-gray-400">No drafts — everything's published!</p>
        ) : (
          <div className="space-y-1">
            {drafts.map((a) => <ArticleListRow key={a.id} article={a} />)}
          </div>
        )}
      </Modal>

      <Modal open={activeModal === 'categories'} onClose={() => setActiveModal(null)} title="Categories">
        {categories.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-gray-400">No categories yet.</p>
        ) : (
          <div className="space-y-2">
            {categories.map((cat) => {
              const count = articles.filter((a) => a.category_id === cat.id).length
              return (
                <div key={cat.id} className="flex items-center justify-between py-2 px-2">
                  <span className="text-sm font-medium text-gray-900 dark:text-white">{cat.name}</span>
                  <span className="text-xs text-gray-500 dark:text-gray-400">{count} article{count !== 1 ? 's' : ''}</span>
                </div>
              )
            })}
          </div>
        )}
      </Modal>

      <Modal open={activeModal === 'views'} onClose={() => setActiveModal(null)} title="Views by Article">
        {published.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-gray-400">No published articles yet.</p>
        ) : (
          <div className="space-y-1">
            {[...published]
              .sort((a, b) => (b.views || 0) - (a.views || 0))
              .map((a) => (
                <div key={a.id} className="flex items-center justify-between py-2 px-2">
                  <span className="text-sm text-gray-900 dark:text-white truncate">{a.title}</span>
                  <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1 shrink-0 ml-2">
                    <Eye size={12} /> {a.views || 0}
                  </span>
                </div>
              ))}
          </div>
        )}
      </Modal>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-8">
        {/* Publishing activity */}
        <div className="lg:col-span-2 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-lg p-5">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp size={16} className="text-red-600 dark:text-red-400" />
            <h3 className="font-semibold text-gray-900 dark:text-white text-sm">Publishing Activity (Last 14 Days)</h3>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={getActivityData(articles)}>
              <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-gray-100 dark:text-zinc-800" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="currentColor" className="text-gray-400" />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="currentColor" className="text-gray-400" />
              <Tooltip
                contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #e5e7eb' }}
              />
              <Line type="monotone" dataKey="count" stroke="#b91c1c" strokeWidth={2} dot={{ r: 3 }} name="Articles" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Category breakdown */}
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-lg p-5">
          <div className="flex items-center gap-2 mb-4">
            <FolderOpen size={16} className="text-red-600 dark:text-red-400" />
            <h3 className="font-semibold text-gray-900 dark:text-white text-sm">By Category</h3>
          </div>
          {categories.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">No categories yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={getCategoryData(articles, categories)}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={75}
                  paddingAngle={2}
                >
                  {getCategoryData(articles, categories).map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Cloudinary Storage Card */}
      {cloudinaryUsage && (() => {
        const usedBytes = cloudinaryUsage.storage?.usage || 0
        const limitBytes = 25 * 1024 * 1024 * 1024 // Cloudinary free = 25GB
        const usedMB = (usedBytes / 1024 / 1024).toFixed(1)
        const limitGB = 25
        const usedPercent = Math.min((usedBytes / limitBytes) * 100, 100).toFixed(1)
        const freePercent = (100 - usedPercent).toFixed(1)

        const bwUsed = cloudinaryUsage.bandwidth?.usage || 0
        const bwLimit = 25 * 1024 * 1024 * 1024
        const bwMB = (bwUsed / 1024 / 1024).toFixed(1)
        const bwPercent = Math.min((bwUsed / bwLimit) * 100, 100).toFixed(1)

        const credits = cloudinaryUsage.credits || null
        const creditsUsed = credits ? Math.abs(credits.usage || 0).toFixed(2) : null
        const creditsLimit = credits?.limit || 25
        const creditsPercent = credits ? Math.min((Math.abs(credits.usage) / creditsLimit) * 100, 100).toFixed(1) : 0

        // Reset date — Cloudinary resets on 1st of next month
        const now = new Date()
        const resetDate = new Date(now.getFullYear(), now.getMonth() + 1, 1)
        const daysUntilReset = Math.ceil((resetDate - now) / (1000 * 60 * 60 * 24))
        const resetDateStr = resetDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })

        return (
          <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-lg p-5 mb-4">
            <div className="flex items-center gap-2 mb-4">
              <FolderOpen size={16} className="text-red-600 dark:text-red-400" />
              <h3 className="font-semibold text-gray-900 dark:text-white text-sm">Cloudinary Storage</h3>
              <span className="ml-auto text-xs text-gray-400 dark:text-gray-500">{cloudinaryUsage.resources || 0} files uploaded</span>
            </div>

            <div className="space-y-4">
              {/* Storage */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Storage</span>
                  <span className="text-sm text-gray-500 dark:text-gray-400">
                    {usedMB} MB used of {limitGB} GB &mdash; <span className="text-green-500 font-medium">{freePercent}% free</span>
                  </span>
                </div>
                <div className="w-full bg-gray-100 dark:bg-zinc-800 rounded-full h-3">
                  <div
                    className={`h-3 rounded-full transition-all ${parseFloat(usedPercent) > 80 ? 'bg-red-500' : 'bg-red-600'}`}
                    style={{ width: `${usedPercent}%` }}
                  />
                </div>
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">{usedPercent}% used</p>
              </div>

              {/* Bandwidth */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Bandwidth</span>
                  <span className="text-sm text-gray-500 dark:text-gray-400">
                    {bwMB} MB used of {limitGB} GB &mdash; <span className="text-blue-500 font-medium">{(100 - bwPercent).toFixed(1)}% free</span>
                  </span>
                </div>
                <div className="w-full bg-gray-100 dark:bg-zinc-800 rounded-full h-3">
                  <div
                    className="bg-blue-500 h-3 rounded-full transition-all"
                    style={{ width: `${bwPercent}%` }}
                  />
                </div>
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">{bwPercent}% used</p>
              </div>

              {/* Credits */}
              {creditsUsed && (
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Credits</span>
                    <span className="text-sm text-gray-500 dark:text-gray-400">
                      {creditsUsed} used of {creditsLimit} &mdash; <span className="text-purple-500 font-medium">{(100 - creditsPercent).toFixed(1)}% free</span>
                    </span>
                  </div>
                  <div className="w-full bg-gray-100 dark:bg-zinc-800 rounded-full h-3">
                    <div
                      className="bg-purple-500 h-3 rounded-full transition-all"
                      style={{ width: `${creditsPercent}%` }}
                    />
                  </div>
                  <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">{creditsPercent}% used</p>
                </div>
              )}

              {/* Reset notice */}
              <div className="flex items-center gap-2 pt-1 border-t border-gray-100 dark:border-zinc-800">
                <span className="text-xs text-gray-400 dark:text-gray-500">
                  🔄 Bandwidth & Credits reset on <span className="font-medium text-gray-600 dark:text-gray-300">{resetDateStr}</span> — <span className="text-green-500 font-medium">{daysUntilReset} days left</span>
                </span>
              </div>
            </div>
          </div>
        )
      })()}

      {/* Views Trend Card */}
      <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-lg p-5 mb-4">
        <div className="flex items-center gap-2 mb-4">
          {viewsTrend.today >= viewsTrend.yesterday
            ? <TrendingUp size={16} className="text-green-500" />
            : <TrendingDown size={16} className="text-red-500" />
          }
          <h3 className="font-semibold text-gray-900 dark:text-white text-sm">Views Today vs Yesterday</h3>
        </div>
        <div className="flex items-end gap-8 mb-4">
          <div>
            <p className="text-3xl font-bold text-gray-900 dark:text-white">{viewsTrend.today.toLocaleString()}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Today</p>
          </div>
          <div>
            <p className="text-xl font-semibold text-gray-400 dark:text-gray-500">{viewsTrend.yesterday.toLocaleString()}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Yesterday</p>
          </div>
          <div className="ml-auto">
            {viewsTrend.yesterday === 0 ? (
              <span className="text-sm text-gray-400">No data</span>
            ) : viewsTrend.today >= viewsTrend.yesterday ? (
              <span className="flex items-center gap-1 text-green-500 font-semibold text-sm bg-green-50 dark:bg-green-950 px-2 py-1 rounded-full">
                <TrendingUp size={14} />
                +{Math.round(((viewsTrend.today - viewsTrend.yesterday) / viewsTrend.yesterday) * 100)}%
              </span>
            ) : (
              <span className="flex items-center gap-1 text-red-500 font-semibold text-sm bg-red-50 dark:bg-red-950 px-2 py-1 rounded-full">
                <TrendingDown size={14} />
                -{Math.round(((viewsTrend.yesterday - viewsTrend.today) / viewsTrend.yesterday) * 100)}%
              </span>
            )}
          </div>
        </div>
        <ResponsiveContainer width="100%" height={80}>
          <BarChart data={viewsTrend.spark} barSize={20}>
            <XAxis dataKey="label" tick={{ fontSize: 10 }} stroke="none" />
            <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
            <Bar dataKey="count" name="Views" radius={[4, 4, 0, 0]}
              fill={viewsTrend.today >= viewsTrend.yesterday ? '#22c55e' : '#ef4444'}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Top articles + recent activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-lg p-5">
          <div className="flex items-center gap-2 mb-3">
            <Eye size={16} className="text-red-600 dark:text-red-400" />
            <h3 className="font-semibold text-gray-900 dark:text-white text-sm">Top Performing Articles</h3>
          </div>
          {published.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">No published articles yet.</p>
          ) : (
            <div className="space-y-1">
              {[...published]
                .sort((a, b) => (b.views || 0) - (a.views || 0))
                .slice(0, 5)
                .map((a, i) => (
                  <button
                    key={a.id}
                    onClick={() => navigate(`/articles/${a.id}/edit`)}
                    className="w-full flex items-center gap-3 py-2 px-2 rounded-md hover:bg-gray-50 dark:hover:bg-zinc-800 transition text-left"
                  >
                    <span className="text-xs font-bold text-gray-300 dark:text-zinc-700 w-4">{i + 1}</span>
                    <span className="text-sm text-gray-900 dark:text-white truncate flex-1">{a.title}</span>
                    <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1 shrink-0">
                      <Eye size={12} /> {a.views || 0}
                    </span>
                  </button>
                ))}
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-lg p-5">
          <div className="flex items-center gap-2 mb-3">
            <Clock size={16} className="text-red-600 dark:text-red-400" />
            <h3 className="font-semibold text-gray-900 dark:text-white text-sm">Recent Activity</h3>
          </div>
          {articles.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">No activity yet.</p>
          ) : (
            <div className="space-y-1">
              {articles.slice(0, 6).map((a) => (
                <button
                  key={a.id}
                  onClick={() => navigate(`/articles/${a.id}/edit`)}
                  className="w-full flex items-center justify-between gap-3 py-2 px-2 rounded-md hover:bg-gray-50 dark:hover:bg-zinc-800 transition text-left"
                >
                  <div className="min-w-0">
                    <p className="text-sm text-gray-900 dark:text-white truncate">{a.title}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {a.status === 'published' ? 'Published' : 'Drafted'} · {timeAgo(a.created_at)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Dashboard