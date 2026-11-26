import { Routes, Route } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { isSupabaseConfigured } from '@/lib/supabase';
import Login from '@/pages/Login';
import Dashboard from '@/pages/Dashboard';
import Languages from '@/pages/Languages';
import LanguageWorkspace from '@/pages/LanguageWorkspace';
import VocabularyPage from '@/pages/Vocabulary';
import ResourcesPage from '@/pages/Resources';
import PracticeStudio from '@/pages/PracticeStudio';

// Placeholder pages for future phases
function PlaceholderPage({ title }: { title: string }) {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-primary-text">{title}</h1>
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-12 text-center">
        <p className="text-primary-text-secondary">Coming soon in the next phase.</p>
      </div>
    </div>
  );
}

export default function App() {
  if (!isSupabaseConfigured) {
    return (
      <div className="min-h-screen bg-primary-bg flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-xl border border-gray-200 shadow-sm p-6 space-y-4">
          <h1 className="text-lg font-bold text-primary-text">
            Configuration Required
          </h1>
          <p className="text-sm text-primary-text-secondary">
            Supabase environment variables are missing. Please add the following variables in your{' '}
            <strong>.env</strong> file or <strong>Vercel Environment Variables</strong> and redeploy:
          </p>
          <ul className="text-xs font-mono bg-gray-50 rounded-lg p-3 space-y-1 text-primary-text">
            <li>VITE_SUPABASE_URL</li>
            <li>VITE_SUPABASE_ANON_KEY</li>
          </ul>
        </div>
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<Dashboard />} />
        <Route path="/languages" element={<Languages />} />
        <Route path="/languages/:code" element={<LanguageWorkspace />} />
        <Route path="/vocabulary" element={<VocabularyPage />} />
        <Route path="/resources" element={<ResourcesPage />} />
        <Route path="/practice" element={<PracticeStudio />} />
        <Route path="/progress" element={<PlaceholderPage title="Progress & Analytics" />} />
      </Route>
    </Routes>
  );
}
