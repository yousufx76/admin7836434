import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import ProtectedRoute from './components/ProtectedRoute'
import Layout from './components/Layout'
import Categories from './pages/Categories'
import Articles from './pages/Articles'
import ArticleEditor from './pages/ArticleEditor'
import Comments from './pages/Comments'
import Profile from './pages/Profile'
import Tags from './pages/Tags'
import Ads from './pages/Ads'
import './App.css'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route path="/" element={<Dashboard />} />
          <Route path="/categories" element={<Categories />} />
          <Route path="/articles" element={<Articles />} />
          <Route path="/articles/new" element={<ArticleEditor />} />
          <Route path="/articles/:id/edit" element={<ArticleEditor />} />
          <Route path="/comments" element={<Comments />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/tags" element={<Tags />} />
          <Route path="/ads" element={<Ads />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App