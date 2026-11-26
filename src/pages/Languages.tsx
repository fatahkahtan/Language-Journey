import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { LANGUAGES } from '@/utils/constants';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import type { Language } from '@/types';
import { ChevronRight, BookOpen } from 'lucide-react';

export default function Languages() {
  const [languages, setLanguages] = useState<Language[]>([]);
  const [vocabCounts, setVocabCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadLanguages();
  }, []);

  async function loadLanguages() {
    try {
      const { data: langs } = await supabase
        .from('languages')
        .select('*')
        .eq('active', true)
        .order('name');

      if (langs) {
        setLanguages(langs);

        // Get vocab counts per language
        const counts: Record<string, number> = {};
        for (const lang of langs) {
          const { count } = await supabase
            .from('vocabulary')
            .select('*', { count: 'exact', head: true })
            .eq('language_id', lang.id);
          counts[lang.id] = count || 0;
        }
        setVocabCounts(counts);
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-primary-text">My Languages</h1>
        <p className="text-primary-text-secondary mt-1">Your learning journey across four languages</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {languages.map((lang) => {
          const info = LANGUAGES[lang.code as keyof typeof LANGUAGES];
          if (!info) return null;

          return (
            <Link key={lang.id} to={`/languages/${lang.code}`}>
              <Card className="hover:shadow-md transition-shadow cursor-pointer group">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">{info.icon}</span>
                    <div>
                      <h3 className="text-lg font-semibold text-primary-text group-hover:text-accent transition-colors">
                        {info.name}
                      </h3>
                      <p className="text-sm" style={{ color: info.color }}>{info.nativeName}</p>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-gray-300 group-hover:text-accent transition-colors" />
                </div>

                <div className="mt-4 flex items-center gap-2">
                  <Badge color={info.color} bgColor={info.bgColor}>{lang.current_level}</Badge>
                  <span className="text-xs text-primary-text-secondary">→</span>
                  <Badge>{lang.target_level}</Badge>
                </div>

                <p className="text-sm text-primary-text-secondary mt-3 line-clamp-2">
                  {lang.learning_objective}
                </p>

                <div className="mt-4 flex items-center gap-4 text-xs text-primary-text-secondary">
                  <div className="flex items-center gap-1">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>{vocabCounts[lang.id] || 0} words</span>
                  </div>
                </div>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
