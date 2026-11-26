import { Routes, Route } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import Login from '@/pages/Login';
import Dashboard from '@/pages/Dashboard';
import Languages from '@/pages/Languages';
import LanguageWorkspace from '@/pages/LanguageWorkspace';
import VocabularyPage from '@/pages/Vocabulary';
import ResourcesPage from '@/pages/Resources';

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
        <Route path="/practice" element={<PlaceholderPage title="Practice Studio" />} />
        <Route path="/progress" element={<PlaceholderPage title="Progress & Analytics" />} />
      </Route>
    </Routes>
  );
}
