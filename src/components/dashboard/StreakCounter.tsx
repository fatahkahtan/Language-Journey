import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { Card } from '@/components/ui/Card';
import { calculateStreak } from '@/utils/dates';
import { Flame, Trophy } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export function StreakCounter() {
  const { user } = useAuth();
  const [currentStreak, setCurrentStreak] = useState(0);
  const [longestStreak, setLongestStreak] = useState(0);

  useEffect(() => {
    if (user) {
      loadStreak();
    }
  }, [user]);

  async function loadStreak() {
    if (!user) return;

    const { data } = await supabase
      .from('learning_logs')
      .select('activity_date')
      .eq('user_id', user.id)
      .order('activity_date', { ascending: false });

    if (data) {
      const dates = data.map(d => d.activity_date);
      const streak = calculateStreak(dates);
      setCurrentStreak(streak.current);
      setLongestStreak(streak.longest);
    }
  }

  return (
    <Card>
      <div className="flex items-center gap-2 mb-3">
        <Flame className="w-4 h-4 text-orange-500" />
        <span className="text-xs font-medium text-primary-text-secondary uppercase tracking-wide">Learning Streak</span>
      </div>
      <div className="flex items-baseline gap-2 mb-1">
        <span className="text-3xl font-bold text-primary-text">{currentStreak}</span>
        <span className="text-sm text-primary-text-secondary">{currentStreak === 1 ? 'day' : 'days'}</span>
      </div>
      <div className="flex items-center gap-1 text-xs text-primary-text-secondary">
        <Trophy className="w-3.5 h-3.5 text-amber-500" />
        <span>Best: {longestStreak} {longestStreak === 1 ? 'day' : 'days'}</span>
      </div>
    </Card>
  );
}
