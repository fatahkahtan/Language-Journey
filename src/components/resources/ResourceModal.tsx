import { useState, useEffect, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { LANGUAGES } from '@/utils/constants';
import type {
  DifficultyLevel,
  Language,
  Resource,
  ResourceCategory,
  ResourceStatus,
} from '@/types';
import type { CreateResourceInput } from '@/services/resourceService';

interface ResourceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Omit<CreateResourceInput, 'user_id'>) => Promise<void>;
  languages: Language[];
  initialData?: Resource | null;
  defaultLanguageId?: string;
}

const CATEGORIES: { value: ResourceCategory; label: string }[] = [
  { value: 'youtube', label: 'YouTube Video' },
  { value: 'podcast', label: 'Podcast' },
  { value: 'music', label: 'Music & Playlist' },
  { value: 'article', label: 'Article & News' },
  { value: 'book', label: 'Online Book & PDF' },
  { value: 'grammar', label: 'Grammar Lesson' },
  { value: 'website', label: 'Learning Website' },
  { value: 'other', label: 'Other' },
];

export function ResourceModal({
  isOpen,
  onClose,
  onSave,
  languages,
  initialData,
  defaultLanguageId,
}: ResourceModalProps) {
  const [languageId, setLanguageId] = useState('');
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [category, setCategory] = useState<ResourceCategory>('youtube');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('beginner');
  const [estimatedDuration, setEstimatedDuration] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<ResourceStatus>('to_learn');
  const [personalNotes, setPersonalNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        setLanguageId(initialData.language_id);
        setTitle(initialData.title);
        setUrl(initialData.url);
        setCategory(initialData.category);
        setDifficulty(initialData.difficulty);
        setEstimatedDuration(
          initialData.estimated_duration !== null
            ? String(initialData.estimated_duration)
            : ''
        );
        setDescription(initialData.description ?? '');
        setStatus(initialData.status);
        setPersonalNotes(initialData.personal_notes ?? '');
      } else {
        setLanguageId(defaultLanguageId || languages[0]?.id || '');
        setTitle('');
        setUrl('');
        setCategory('youtube');
        setDifficulty('beginner');
        setEstimatedDuration('');
        setDescription('');
        setStatus('to_learn');
        setPersonalNotes('');
      }
      setError(null);
    }
  }, [isOpen, initialData, defaultLanguageId, languages]);

  if (!isOpen) return null;

  const isValidUrl = (val: string) => {
    try {
      const parsed = new URL(val);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      return false;
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!languageId) {
      setError('Please select a language.');
      return;
    }
    if (!title.trim()) {
      setError('Title is required.');
      return;
    }
    const trimmedUrl = url.trim();
    if (!trimmedUrl || !isValidUrl(trimmedUrl)) {
      setError('Please enter a valid URL starting with http:// or https://');
      return;
    }

    const parsedDuration = estimatedDuration
      ? parseInt(estimatedDuration, 10)
      : null;

    setSaving(true);
    setError(null);
    try {
      await onSave({
        language_id: languageId,
        title: title.trim(),
        url: trimmedUrl,
        category,
        difficulty,
        estimated_duration:
          parsedDuration && parsedDuration > 0 ? parsedDuration : null,
        description: description.trim() || null,
        status,
        personal_notes: personalNotes.trim() || null,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save resource.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
      <div className="bg-white rounded-xl border border-gray-100 shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 sticky top-0 bg-white z-10">
          <h2 className="text-lg font-semibold text-primary-text">
            {initialData ? 'Edit Resource' : 'Add Learning Resource'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Language Selector */}
          <div>
            <label className="block text-sm font-medium text-primary-text mb-1.5">
              Language
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {languages.map((lang) => {
                const info = LANGUAGES[lang.code];
                const selected = languageId === lang.id;
                return (
                  <button
                    key={lang.id}
                    type="button"
                    onClick={() => setLanguageId(lang.id)}
                    className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border text-sm font-medium transition-colors ${
                      selected
                        ? 'border-accent bg-accent-light text-accent-hover'
                        : 'border-gray-200 bg-white text-primary-text-secondary hover:bg-gray-50'
                    }`}
                  >
                    <span>{info?.icon}</span>
                    <span>{info?.name ?? lang.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-primary-text mb-1.5">
              Title <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Talk To Me In Korean Level 1"
              className="w-full px-3.5 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
            />
          </div>

          {/* URL */}
          <div>
            <label className="block text-sm font-medium text-primary-text mb-1.5">
              URL <span className="text-red-500">*</span>
            </label>
            <input
              type="url"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://..."
              className="w-full px-3.5 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
            />
          </div>

          {/* Category & Difficulty */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-primary-text mb-1.5">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ResourceCategory)}
                className="w-full px-3.5 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-primary-text mb-1.5">
                Difficulty
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                className="w-full px-3.5 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>
          </div>

          {/* Estimated Duration & Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-primary-text mb-1.5">
                Est. Duration (minutes)
              </label>
              <input
                type="number"
                min={1}
                value={estimatedDuration}
                onChange={(e) => setEstimatedDuration(e.target.value)}
                placeholder="e.g., 20"
                className="w-full px-3.5 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-primary-text mb-1.5">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ResourceStatus)}
                className="w-full px-3.5 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
              >
                <option value="to_learn">To Learn</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-primary-text mb-1.5">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief summary of what this resource covers..."
              className="w-full px-3.5 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
            />
          </div>

          {/* Personal Notes */}
          <div>
            <label className="block text-sm font-medium text-primary-text mb-1.5">
              Personal Notes
            </label>
            <textarea
              rows={2}
              value={personalNotes}
              onChange={(e) => setPersonalNotes(e.target.value)}
              placeholder="Key takeaways, timestamps, or study reminders..."
              className="w-full px-3.5 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
            />
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
            <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {initialData ? 'Save Changes' : 'Add Resource'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
