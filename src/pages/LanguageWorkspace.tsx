import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { LANGUAGES } from '@/utils/constants';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import type { Language, LearningLog, LanguageCode } from '@/types';
import { ArrowLeft, BookOpen, Clock, Target, TrendingUp, FileText, Mic, PenTool, Headphones, MessageSquare } from 'lucide-react';
import { formatDate, formatDuration } from '@/utils/dates';

const LEARNING_MODULES: Record<string, { title: string; icon: typeof BookOpen; description: string }[]> = {
  en: [
    { title: 'TOEFL Practice', icon: FileText, description: 'Track TOEFL practice tests and scores' },
    { title: 'IELTS Practice', icon: FileText, description: 'Track IELTS practice and band scores' },
    { title: 'Speaking Journal', icon: Mic, description: 'Record speaking practice sessions' },
    { title: 'Academic Vocabulary', icon: BookOpen, description: 'Build academic word knowledge' },
    { title: 'Essay Writing', icon: PenTool, description: 'Practice essay and writing tasks' },
  ],
  ar: [
    { title: 'Vocabulary Revival', icon: BookOpen, description: 'Reactivate forgotten vocabulary' },
    { title: 'Arabic Reading', icon: FileText, description: 'Track Arabic reading practice' },
    { title: 'Daily Conversation', icon: MessageSquare, description: 'Practice conversational Arabic' },
    { title: 'Nahwu & Sharaf', icon: Target, description: 'Review Arabic grammar rules' },
    { title: 'Arabic Writing', icon: PenTool, description: 'Practice Arabic writing' },
  ],
  zh: [
    { title: 'HSK Vocabulary', icon: BookOpen, description: 'Track HSK level vocabulary' },
    { title: 'Hanzi Library', icon: FileText, description: 'Build Hanzi character knowledge' },
    { title: 'Pinyin & Tones', icon: Mic, description: 'Practice pronunciation and tones' },
    { title: 'Class Notes', icon: PenTool, description: 'Notes from Mandarin classes' },
    { title: 'HSK Practice', icon: Target, description: 'HSK test preparation' },
  ],
  ko: [
    { title: 'Hangul Vocabulary', icon: BookOpen, description: 'Build Hangul vocabulary bank' },
    { title: 'Grammar Patterns', icon: FileText, description: 'Korean grammar pattern library' },
    { title: 'K-drama & K-pop Notes', icon: Headphones, description: 'Learn from Korean media' },
    { title: 'Sentence Practice', icon: PenTool, description: 'Daily Korean sentence writing' },
    { title: 'Conversation Journal', icon: MessageSquare, description: 'Korean conversation practice' },
  ],
};

export default function LanguageWorkspace() {
  const { code } = useParams<{ code: string }>();
  const [language, setLanguage] = useState<Language | null>(null);
  const [recentLogs, setRecentLogs] = useState<LearningLog[]>([]);
  const [vocabCount, setVocabCount] = useState(0);
  const [totalMinutes, setTotalMinutes] = useState(0);
  const [loading, setLoading] = useState(true);

  const langInfo = code ? LANGUAGES[code as LanguageCode] : null;
  const modules = code ? LEARNING_MODULES[code] || [] : [];

  useEffect(() => {
    if (code) loadWorkspace();
  }, [code]);

  async function loadWorkspace() {
    try {
      const { data: lang } = await supabase
        .from('languages')
        .select('*')
        .eq('code', code)
        .single();

      if (lang) {
        setLanguage(lang);

        // Load recent logs
        const { data: logs } = await supabase
          .from('learning_logs')
          .select('*')
          .eq('language_id', lang.id)
          .order('created_at', { ascending: false })
          .limit(10);

        if (logs) {
          setRecentLogs(logs);
          setTotalMinutes(logs.reduce((s, l) => s + l.duration_minutes, 0));
        }

        // Vocab count
        const { count } = await supabase
          .from('vocabulary')
          .select('*', { count: 'exact', head: true })
          .eq('language_id', lang.id);

        setVocabCount(count || 0);
      }
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!language || !langInfo) {
    return <EmptyState icon={BookOpen} title="Language not found" />;
  }

  return (
    <div className="space-y-6">
      {/* Back + Header */}
      <div>
        <Link to="/languages" className="inline-flex items-center gap-1 text-sm text-primary-text-secondary hover:text-accent mb-4">
          <ArrowLeft className="w-4 h-4" />
          Back to Languages
        </Link>
        <div className="flex items-center gap-4">
          <span className="text-4xl">{langInfo.icon}</span>
          <div>
            <h1 className="text-2xl font-bold text-primary-text">{langInfo.name}</h1>
            <p className="text-sm" style={{ color: langInfo.color }}>{langInfo.nativeName}</p>
          </div>
          <div className="ml-auto flex gap-2">
            <Badge color={langInfo.color} bgColor={langInfo.bgColor}>{language.current_level}</Badge>
            <Badge>Target: {language.target_level}</Badge>
          </div>
        </div>
      </div>

      {/* Objective */}
      <Card>
        <div className="flex items-start gap-3">
          <Target className="w-5 h-5 text-accent mt-0.5" />
          <div>
            <h3 className="text-sm font-semibold text-primary-text mb-1">Learning Objective</h3>
            <p className="text-sm text-primary-text-secondary">{language.learning_objective}</p>
          </div>
        </div>
      </Card>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <BookOpen className="w-5 h-5 text-primary-text-secondary mb-2" />
          <p className="text-2xl font-bold text-primary-text">{vocabCount}</p>
          <p className="text-xs text-primary-text-secondary">Words learned</p>
        </Card>
        <Card>
          <Clock className="w-5 h-5 text-primary-text-secondary mb-2" />
          <p className="text-2xl font-bold text-primary-text">{formatDuration(totalMinutes)}</p>
          <p className="text-xs text-primary-text-secondary">Total study time</p>
        </Card>
        <Card>
          <TrendingUp className="w-5 h-5 text-primary-text-secondary mb-2" />
          <p className="text-2xl font-bold text-primary-text">{recentLogs.length}</p>
          <p className="text-xs text-primary-text-secondary">Recent sessions</p>
        </Card>
        <Card>
          <Target className="w-5 h-5 text-primary-text-secondary mb-2" />
          <p className="text-2xl font-bold text-primary-text">{language.current_level}</p>
          <p className="text-xs text-primary-text-secondary">Current level</p>
        </Card>
      </div>

      {/* Learning Modules */}
      <div>
        <h2 className="text-lg font-semibold text-primary-text mb-3">Learning Modules</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {modules.map((mod) => (
            <Card key={mod.title} className="hover:shadow-md transition-shadow cursor-pointer group">
              <mod.icon className="w-5 h-5 mb-2" style={{ color: langInfo.color }} />
              <h3 className="text-sm font-semibold text-primary-text group-hover:text-accent transition-colors">{mod.title}</h3>
              <p className="text-xs text-primary-text-secondary mt-1">{mod.description}</p>
            </Card>
          ))}
        </div>
      </div>

      {/* Recent Activity */}
      {recentLogs.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold text-primary-text mb-3">Recent Activity</h2>
          <Card padding="none">
            <div className="divide-y divide-gray-50">
              {recentLogs.map((log) => (
                <div key={log.id} className="px-5 py-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-primary-text capitalize">{log.activity_type}</p>
                    <p className="text-xs text-primary-text-secondary">{formatDate(log.activity_date, 'MMM d, yyyy')}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-primary-text">{formatDuration(log.duration_minutes)}</p>
                    {log.notes && <p className="text-xs text-primary-text-secondary truncate max-w-[200px]">{log.notes}</p>}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
