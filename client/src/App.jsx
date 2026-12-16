import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import { ToastProvider } from './components/Toast.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Bookmarks from './pages/Bookmarks.jsx';
import Favorites from './pages/Favorites.jsx';
import Categories from './pages/Categories.jsx';
import './App.css';

function NotFound() {
  return (
    <section className="page">
      <div className="not-found">
        <h2>Page not found</h2>
        <p>The page you are looking for does not exist. Use the sidebar to navigate back.</p>
      </div>
    </section>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/bookmarks" element={<Bookmarks />} />
          <Route path="/favorites" element={<Favorites />} />
          <Route path="/categories" element={<Categories />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </ToastProvider>
  );
}
