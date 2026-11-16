import React, { useState, useEffect } from 'react';
import {
  Flame,
  Award,
  BookOpen,
  Zap,
  Star,
  PenTool,
  GraduationCap,
  Clock,
  Play,
  Pause,
  CheckCircle2,
  Sparkles,
  Trophy,
  Target
} from 'lucide-react';
import { User, Badge } from '../types';
import { fireConfetti } from '../utils/celebrate';

interface GamificationViewProps {
  currentUser: User;
  onUpdateGoal: (newGoal: number) => void;
}

export const GamificationView: React.FC<GamificationViewProps> = ({
  currentUser,
  onUpdateGoal,
}) => {
  // Reading Timer state
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [pagesLogged, setPagesLogged] = useState(15);
  const [sessionNotes, setSessionNotes] = useState('');
  const [completedSessionsCount, setCompletedSessionsCount] = useState(12);

  useEffect(() => {
    let interval: any = null;
    if (isTimerRunning) {
      interval = setInterval(() => {
        setTimerSeconds(sec => sec + 1);
      }, 1000);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning]);

  const handleFinishSession = () => {
    setIsTimerRunning(false);
    fireConfetti();
    setCompletedSessionsCount(c => c + 1);
    alert(`Great reading habit! Logged ${Math.floor(timerSeconds / 60)} minutes and ${pagesLogged} pages toward your streak.`);
    setTimerSeconds(0);
    setSessionNotes('');
  };

  const getBadgeIcon = (iconName: string) => {
    switch (iconName) {
      case 'Flame': return <Flame className="w-5 h-5 text-amber-500" />;
      case 'BookOpen': return <BookOpen className="w-5 h-5 text-blue-500" />;
      case 'GraduationCap': return <GraduationCap className="w-5 h-5 text-indigo-500" />;
      case 'Zap': return <Zap className="w-5 h-5 text-yellow-500" />;
      case 'Star': return <Star className="w-5 h-5 text-amber-500" />;
      case 'PenTool': return <PenTool className="w-5 h-5 text-emerald-500" />;
      default: return <Award className="w-5 h-5 text-blue-500" />;
    }
  };

  const formatTimer = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const goalPercent = Math.min(
    100,
    Math.round((currentUser.readingGoal.booksReadThisMonth / currentUser.readingGoal.monthlyTarget) * 100)
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      
      {/* Top Banner with Streak Highlight */}
      <div className="bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 rounded-3xl p-6 sm:p-8 text-white shadow-xl flex flex-col md:flex-row items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-white text-xs font-bold mb-2">
            <Trophy className="w-3.5 h-3.5" />
            SmartLib Scholar League
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">Reading Dashboard & Badges</h1>
          <p className="text-white/90 text-xs sm:text-sm mt-1 max-w-xl">
            Build consistent daily study habits, unlock scholastic achievements, and level up your library member rank.
          </p>
        </div>

        {/* Big Streak Counter Card */}
        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-5 border border-white/20 text-center shrink-0 min-w-[180px]">
          <div className="w-12 h-12 mx-auto rounded-full bg-white text-amber-500 flex items-center justify-center shadow-lg mb-2">
            <Flame className="w-7 h-7 fill-amber-500" />
          </div>
          <span className="text-3xl font-black block tracking-tight">{currentUser.readingStreak} Days</span>
          <span className="text-xs font-semibold text-amber-100 uppercase tracking-wider">Active Daily Streak</span>
        </div>
      </div>

      {/* Grid: Goals & Reading Timer */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        
        {/* Left: Monthly Reading Goal (6 cols) */}
        <div className="md:col-span-6 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Target className="w-5 h-5 text-blue-600" />
                <h3 className="font-bold text-base text-slate-900">September Reading Goal</h3>
              </div>
              <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-full">
                {goalPercent}% Complete
              </span>
            </div>

            <p className="text-xs text-slate-500 mt-1">
              Track your pace against your personalized monthly target.
            </p>

            {/* Progress Bar */}
            <div className="mt-6">
              <div className="flex justify-between text-xs font-bold text-slate-700 mb-1.5">
                <span>{currentUser.readingGoal.booksReadThisMonth} Books Finished</span>
                <span>Target: {currentUser.readingGoal.monthlyTarget} Books</span>
              </div>
              <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full transition-all duration-500"
                  style={{ width: `${goalPercent}%` }}
                />
              </div>
            </div>

            {/* Metric Chips */}
            <div className="grid grid-cols-2 gap-3 mt-6">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Pages Read</span>
                <span className="text-lg font-extrabold text-slate-900">{currentUser.readingGoal.pagesReadThisMonth}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Study Sessions</span>
                <span className="text-lg font-extrabold text-slate-900">{completedSessionsCount} logged</span>
              </div>
            </div>
          </div>

          {/* Quick adjust target */}
          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium">Adjust Goal Target:</span>
            <div className="flex items-center gap-2">
              {[3, 4, 6, 8].map(target => (
                <button
                  key={target}
                  onClick={() => onUpdateGoal(target)}
                  className={`px-2.5 py-1 rounded-lg font-bold transition-all ${
                    currentUser.readingGoal.monthlyTarget === target
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {target}
                </button>
              ))}
            </div>
          </div>

        </div>

        {/* Right: Interactive Reading Focus Timer (6 cols) */}
        <div className="md:col-span-6 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-amber-500" />
                <h3 className="font-bold text-base text-slate-900">Focus Reading Timer</h3>
              </div>
              <span className="text-xs font-semibold text-slate-400">Pomodoro Session</span>
            </div>

            <p className="text-xs text-slate-500 mt-1">
              Time your study intervals. Log pages read to maintain your daily streak!
            </p>

            {/* Timer Clock Display */}
            <div className="my-6 text-center">
              <span className="font-mono text-4xl sm:text-5xl font-black text-slate-900 tracking-tight">
                {formatTimer(timerSeconds)}
              </span>
              <p className="text-xs text-slate-400 mt-1">Focus Time Logged</p>
            </div>

            {/* Controls */}
            <div className="flex items-center justify-center gap-3">
              <button
                onClick={() => setIsTimerRunning(!isTimerRunning)}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs shadow-md transition-all active:scale-95 ${
                  isTimerRunning
                    ? 'bg-amber-500 hover:bg-amber-600 text-white'
                    : 'bg-blue-600 hover:bg-blue-700 text-white'
                }`}
              >
                {isTimerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{isTimerRunning ? 'Pause Session' : 'Start Reading'}</span>
              </button>

              {timerSeconds > 0 && (
                <button
                  onClick={handleFinishSession}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-sm transition-all"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Log & Claim Streak</span>
                </button>
              )}
            </div>
          </div>

          {/* Pages input */}
          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-600 font-medium">Pages read this session:</span>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="1"
                max="200"
                value={pagesLogged}
                onChange={(e) => setPagesLogged(Number(e.target.value))}
                className="w-16 px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-center font-bold text-xs"
              />
              <span className="text-slate-400">pages</span>
            </div>
          </div>

        </div>

      </div>

      {/* Gamification Badges Gallery */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Scholastic Badges & Achievements</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Unlock badges by exploring categories, writing peer reviews, and sustaining daily reading streaks.
            </p>
          </div>
          <span className="text-xs font-bold px-3 py-1 bg-amber-50 text-amber-800 border border-amber-200 rounded-full">
            {currentUser.badges.filter(b => b.isUnlocked).length} of {currentUser.badges.length} Unlocked
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {currentUser.badges.map(badge => (
            <div
              key={badge.id}
              className={`p-4 rounded-2xl border transition-all flex items-start gap-3.5 ${
                badge.isUnlocked
                  ? 'bg-gradient-to-br from-white to-slate-50/60 border-slate-200 shadow-xs'
                  : 'bg-slate-50/60 border-slate-200/60 opacity-60'
              }`}
            >
              <div
                className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 shadow-xs ${
                  badge.isUnlocked ? 'bg-amber-50 border border-amber-200' : 'bg-slate-200 text-slate-400'
                }`}
              >
                {getBadgeIcon(badge.icon)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-xs sm:text-sm text-slate-900 truncate">
                    {badge.name}
                  </h4>
                  {badge.isUnlocked && (
                    <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">
                      Earned
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  {badge.description}
                </p>
                {badge.unlockedAt && (
                  <span className="text-[10px] text-slate-400 mt-2 block">
                    Unlocked on {new Date(badge.unlockedAt).toLocaleDateString()}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};
