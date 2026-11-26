import { useState, useMemo } from 'react';
import {
  Search,
  ExternalLink,
  Edit2,
  Trash2,
  Library,
  Clock,
  CheckCircle2,
  Bookmark,
  PlayCircle,
  Archive,
  Youtube,
  Mic,
  Music,
  Newspaper,
  BookOpen,
  GraduationCap,
  Globe,
  Link2,
  Plus,
  StickyNote,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { LANGUAGES } from '@/utils/constants';
import { formatDate, formatDuration } from '@/utils/dates';
import type {
  Language,
  LanguageCode,
  Resource,
  ResourceCategory,
  ResourceStatus,
} from '@/types';

interface ResourceListProps {
  resources: Resource[];
  languages: Language[];
  selectedLanguageCode: LanguageCode | 'all';
  onLanguageFilterChange: (code: LanguageCode | 'all') => void;
  onEdit: (resource: Resource) => void;
  onDelete: (id: string) => Promise<void>;
  onStatusChange: (id: string, status: ResourceStatus) => Promise<void>;
  onSaveVocabFromResource: (resource: Resource) => void;
  onAddClick: () => void;
}

const CATEGORY_META: Record<
  ResourceCategory,
  { label: string; icon: typeof Youtube }
> = {
  youtube: { label: 'YouTube', icon: Youtube },
  podcast: { label: 'Podcast', icon: Mic },
  music: { label: 'Music', icon: Music },
  article: { label: 'Article', icon: Newspaper },
  book: { label: 'Book / PDF', icon: BookOpen },
  grammar: { label: 'Grammar', icon: GraduationCap },
  website: { label: 'Website', icon: Globe },
  other: { label: 'Other', icon: Link2 },
};

const STATUS_META: Record<
  ResourceStatus,
  { label: string; color: string; bgColor: string; icon: typeof Bookmark }
> = {
  to_learn: {
    label: 'To Learn',
    color: '#475569',
    bgColor: '#F1F5F9',
    icon: Bookmark,
  },
  in_progress: {
    label: 'In Progress',
    color: '#B45309',
    bgColor: '#FEF3C7',
    icon: PlayCircle,
  },
  completed: {
    label: 'Completed',
    color: '#15803D',
    bgColor: '#DCFCE7',
    icon: CheckCircle2,
  },
  archived: {
    label: 'Archived',
    color: '#64748B',
    bgColor: '#F3F4F6',
    icon: Archive,
  },
};

export function ResourceList({
  resources,
  languages,
  selectedLanguageCode,
  onLanguageFilterChange,
  onEdit,
  onDelete,
  onStatusChange,
  onSaveVocabFromResource,
  onAddClick,
}: ResourceListProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<ResourceCategory | 'all'>(
    'all'
  );
  const [statusFilter, setStatusFilter] = useState<ResourceStatus | 'all'>('all');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const langById = useMemo(() => {
    const map: Record<string, Language> = {};
    for (const l of languages) map[l.id] = l;
    return map;
  }, [languages]);

  const filteredResources = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return resources.filter((r) => {
      const lang = langById[r.language_id];
      if (selectedLanguageCode !== 'all' && lang?.code !== selectedLanguageCode) {
        return false;
      }
      if (categoryFilter !== 'all' && r.category !== categoryFilter) {
        return false;
      }
      if (statusFilter !== 'all' && r.status !== statusFilter) {
        return false;
      }
      if (q) {
        const matchTitle = r.title.toLowerCase().includes(q);
        const matchDesc = r.description?.toLowerCase().includes(q) ?? false;
        const matchNotes = r.personal_notes?.toLowerCase().includes(q) ?? false;
        const matchUrl = r.url.toLowerCase().includes(q);
        if (!matchTitle && !matchDesc && !matchNotes && !matchUrl) return false;
      }
      return true;
    });
  }, [
    resources,
    langById,
    selectedLanguageCode,
    categoryFilter,
    statusFilter,
    searchQuery,
  ]);

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await onDelete(id);
    } finally {
      setDeletingId(null);
    }
  };

  const handleStatusUpdate = async (id: string, status: ResourceStatus) => {
    setUpdatingId(id);
    try {
      await onStatusChange(id, status);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Filters */}
      <Card padding="sm" className="space-y-3">
        {/* Language pills */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onLanguageFilterChange('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              selectedLanguageCode === 'all'
                ? 'bg-accent text-white'
                : 'bg-gray-100 text-primary-text-secondary hover:bg-gray-200'
            }`}
          >
            All Languages
          </button>
          {(['en', 'ar', 'zh', 'ko'] as LanguageCode[]).map((code) => {
            const info = LANGUAGES[code];
            return (
              <button
                key={code}
                type="button"
                onClick={() => onLanguageFilterChange(code)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  selectedLanguageCode === code
                    ? 'bg-accent text-white'
                    : 'bg-gray-100 text-primary-text-secondary hover:bg-gray-200'
                }`}
              >
                <span>{info.icon}</span>
                <span>{info.name}</span>
              </button>
            );
          })}
        </div>

        {/* Search + Category + Status */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <div className="sm:col-span-6 relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search titles, descriptions, notes..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
            />
          </div>

          <div className="sm:col-span-3">
            <select
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(e.target.value as ResourceCategory | 'all')
              }
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
            >
              <option value="all">All Categories</option>
              {(Object.keys(CATEGORY_META) as ResourceCategory[]).map((cat) => (
                <option key={cat} value={cat}>
                  {CATEGORY_META[cat].label}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as ResourceStatus | 'all')
              }
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
            >
              <option value="all">All Statuses</option>
              <option value="to_learn">To Learn</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="archived">Archived</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Results count */}
      <div className="text-xs text-primary-text-secondary px-1">
        Showing {filteredResources.length} of {resources.length}{' '}
        {resources.length === 1 ? 'resource' : 'resources'}
      </div>

      {/* Empty State or Grid */}
      {filteredResources.length === 0 ? (
        <Card>
          <EmptyState
            icon={Library}
            title={
              resources.length === 0
                ? 'No learning resources yet'
                : 'No matching resources found'
            }
            description={
              resources.length === 0
                ? 'Save YouTube videos, podcasts, playlists, articles, and grammar sites here.'
                : 'Try adjusting your search or filters.'
            }
            action={
              resources.length === 0 ? (
                <Button onClick={onAddClick}>Add Your First Resource</Button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredResources.map((res) => {
            const lang = langById[res.language_id];
            const langCode = (lang?.code ?? 'en') as LanguageCode;
            const langInfo = LANGUAGES[langCode];
            const catMeta = CATEGORY_META[res.category] ?? CATEGORY_META.other;
            const CatIcon = catMeta.icon;
            const statusMeta = STATUS_META[res.status];
            const StatusIcon = statusMeta.icon;

            return (
              <Card
                key={res.id}
                className="flex flex-col justify-between gap-3 hover:shadow-md transition-shadow"
              >
                <div className="space-y-3">
                  {/* Top Badges & Edit/Delete */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center flex-wrap gap-1.5">
                      {langInfo && (
                        <Badge color={langInfo.color} bgColor={langInfo.bgColor}>
                          {langInfo.icon} {langInfo.name}
                        </Badge>
                      )}
                      <Badge>
                        <CatIcon className="w-3 h-3 mr-1" />
                        {catMeta.label}
                      </Badge>
                      <Badge color={statusMeta.color} bgColor={statusMeta.bgColor}>
                        <StatusIcon className="w-3 h-3 mr-1" />
                        {statusMeta.label}
                      </Badge>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEdit(res)}
                        className="p-1.5 text-gray-400 hover:text-accent hover:bg-accent-light rounded-lg transition-colors"
                        title="Edit resource"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === res.id}
                        onClick={() => handleDelete(res.id)}
                        className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                        title="Delete resource"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Title & Description */}
                  <div>
                    <h3 className="text-base font-semibold text-primary-text">
                      {res.title}
                    </h3>
                    {res.description && (
                      <p className="text-xs text-primary-text-secondary mt-1 line-clamp-2">
                        {res.description}
                      </p>
                    )}
                  </div>

                  {/* Personal Notes */}
                  {res.personal_notes && (
                    <div className="bg-primary-bg rounded-lg p-2.5 text-xs text-primary-text-secondary flex items-start gap-2">
                      <StickyNote className="w-3.5 h-3.5 text-accent flex-shrink-0 mt-0.5" />
                      <p className="line-clamp-2">{res.personal_notes}</p>
                    </div>
                  )}
                </div>

                {/* Footer metadata + Actions */}
                <div className="space-y-3 pt-2 border-t border-gray-50">
                  <div className="flex items-center justify-between text-[11px] text-primary-text-secondary">
                    <div className="flex items-center gap-3 capitalize">
                      <span>{res.difficulty}</span>
                      {res.estimated_duration && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatDuration(res.estimated_duration)}
                        </span>
                      )}
                    </div>
                    <span>Added {formatDate(res.created_at, 'MMM d, yyyy')}</span>
                  </div>

                  <div className="flex items-center flex-wrap gap-2">
                    <a
                      href={res.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent text-white hover:bg-accent-hover text-xs font-medium transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Open Link
                    </a>

                    {res.status !== 'completed' && (
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        disabled={updatingId === res.id}
                        onClick={() => handleStatusUpdate(res.id, 'completed')}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />
                        Mark Complete
                      </Button>
                    )}

                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => onSaveVocabFromResource(res)}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Save Word
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
