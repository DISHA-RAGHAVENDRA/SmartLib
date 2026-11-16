import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Send,
  BookOpen,
  Bot,
  User as UserIcon,
  Flame,
  ArrowRight,
  Lightbulb,
  Compass,
  CheckCircle2
} from 'lucide-react';
import { Book, User } from '../types';

interface RecommendationItem {
  book: Book;
  score: number;
  aiReason: string;
}

interface AIRecommendationsViewProps {
  currentUser: User;
  onSelectBook: (book: Book) => void;
  onBorrowBook: (book: Book) => void;
}

export const AIRecommendationsView: React.FC<AIRecommendationsViewProps> = ({
  currentUser,
  onSelectBook,
  onBorrowBook,
}) => {
  const [recommendations, setRecommendations] = useState<RecommendationItem[]>([]);
  const [loadingRecs, setLoadingRecs] = useState(true);
  
  // Ask the Library Chat state
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant'; text: string; time: string }[]>([
    {
      role: 'assistant',
      text: `Hello ${currentUser.name}! 📚 I am your SmartLib AI Librarian. Ask me for personalized study roadmaps, book recommendations across our physical stacks, or explanations of technical concepts.`,
      time: 'Just now',
    },
  ]);
  const [inputQuery, setInputQuery] = useState('');
  const [isAsking, setIsAsking] = useState(false);

  useEffect(() => {
    fetchRecommendations();
  }, [currentUser.id]);

  const fetchRecommendations = async () => {
    setLoadingRecs(true);
    try {
      const res = await fetch('/api/recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser.id }),
      });
      const data = await res.json();
      setRecommendations(data.recommendations || []);
    } catch (err) {
      console.error('Failed to fetch recommendations:', err);
    } finally {
      setLoadingRecs(false);
    }
  };

  const handleSendMessage = async (queryText?: string) => {
    const textToSend = queryText || inputQuery;
    if (!textToSend.trim() || isAsking) return;

    const userMsg = {
      role: 'user' as const,
      text: textToSend,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages(prev => [...prev, userMsg]);
    if (!queryText) setInputQuery('');
    setIsAsking(true);

    try {
      const res = await fetch('/api/ask-library', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: textToSend }),
      });
      const data = await res.json();

      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          text: data.answer || 'Sorry, I could not generate an answer right now. Please try again.',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch (err) {
      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          text: 'Connection to library AI failed. Please check your internet or retry in a moment.',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setIsAsking(false);
    }
  };

  const quickPrompts = [
    'What should I read to learn distributed systems & databases?',
    'I loved Clean Code. What book should I read next for architecture?',
    'Recommend top books for mastering AI & deep learning',
    'How does book renewal and the late fine calculation work?',
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      
      {/* Top Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white p-6 sm:p-8 shadow-xl">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs font-semibold border border-blue-400/30 mb-3">
            <Sparkles className="w-3.5 h-3.5 text-blue-300" />
            Personalized Academic Intelligence
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            AI Book Recommender & Library Assistant
          </h1>
          <p className="text-slate-300 text-xs sm:text-sm mt-2 leading-relaxed">
            Synthesizing your borrowing history in {currentUser.department}, category affinities, and reading goals to guide your next academic milestone.
          </p>
        </div>
      </div>

      {/* Grid: 2 Columns on Desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column (5 cols): AI Content-Based Recommendations */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Compass className="w-5 h-5 text-blue-600" />
              <h2 className="text-lg font-bold text-slate-900">Tailored For You</h2>
            </div>
            <button
              onClick={fetchRecommendations}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              Refresh
            </button>
          </div>

          {loadingRecs ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-32 bg-slate-100 rounded-2xl animate-pulse" />
              ))}
            </div>
          ) : recommendations.length === 0 ? (
            <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 text-slate-500 text-xs">
              No recommendations available yet. Borrow a book to train the recommendation engine!
            </div>
          ) : (
            <div className="space-y-3">
              {recommendations.map(({ book, score, aiReason }) => (
                <div
                  key={book.id}
                  className="bg-white rounded-2xl border border-slate-200/80 p-4 hover:border-blue-300 hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div className="flex items-start gap-3.5">
                    <img
                      src={book.coverUrl}
                      alt={book.title}
                      onClick={() => onSelectBook(book)}
                      className="w-16 h-22 object-cover rounded-xl shadow-sm shrink-0 cursor-pointer hover:opacity-90"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                          {book.category}
                        </span>
                        <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                          <Flame className="w-3.5 h-3.5 fill-emerald-500 text-emerald-500" />
                          {Math.min(99, score)}% Match
                        </span>
                      </div>
                      <h4
                        onClick={() => onSelectBook(book)}
                        className="font-bold text-xs sm:text-sm text-slate-900 mt-1 line-clamp-1 hover:text-blue-600 cursor-pointer"
                      >
                        {book.title}
                      </h4>
                      <p className="text-[11px] text-slate-500">by {book.author}</p>
                      
                      {/* AI Rationale Quote */}
                      <p className="text-[11px] text-slate-600 mt-2 bg-blue-50/50 p-2 rounded-lg border border-blue-100/80 leading-relaxed italic">
                        "{aiReason}"
                      </p>
                    </div>
                  </div>

                  {/* Actions Footer */}
                  <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-[11px] font-mono text-slate-500">
                      {book.availableCopies > 0 ? `${book.availableCopies} available` : 'In Queue'}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => onSelectBook(book)}
                        className="text-xs font-semibold text-slate-600 hover:text-slate-900"
                      >
                        Details
                      </button>
                      {book.availableCopies > 0 && (
                        <button
                          onClick={() => onBorrowBook(book)}
                          className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm"
                        >
                          Borrow
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Column (7 cols): Ask the Library (Conversational Assistant) */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 shadow-sm flex flex-col h-[650px] overflow-hidden">
          
          {/* Chat Header */}
          <div className="p-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-sm">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Ask the Library</h3>
                <p className="text-[11px] text-slate-500">Powered by Gemini AI • Real-time Catalog Awareness</p>
              </div>
            </div>
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              Online
            </span>
          </div>

          {/* Messages Stream */}
          <div className="flex-1 p-4 overflow-y-auto space-y-4">
            {messages.map((msg, index) => (
              <div
                key={index}
                className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'assistant' && (
                  <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center shrink-0 mt-0.5">
                    <Bot className="w-4 h-4" />
                  </div>
                )}
                <div
                  className={`max-w-[85%] rounded-2xl p-3.5 text-xs leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-blue-600 text-white rounded-tr-none'
                      : 'bg-slate-100/90 text-slate-800 rounded-tl-none border border-slate-200/60 whitespace-pre-line'
                  }`}
                >
                  {msg.role === 'assistant' ? (
  <div className="space-y-2 text-xs leading-relaxed
    [&_h1]:text-lg [&_h1]:font-bold
    [&_h2]:text-base [&_h2]:font-bold
    [&_h3]:text-sm [&_h3]:font-bold
    [&_p]:my-2
    [&_ul]:list-disc [&_ul]:pl-5
    [&_ol]:list-decimal [&_ol]:pl-5
    [&_li]:my-1
    [&_strong]:font-bold
    [&_blockquote]:border-l-2 [&_blockquote]:pl-3
    [&_table]:w-full [&_table]:border-collapse
    [&_th]:border [&_th]:p-2 [&_th]:font-bold
    [&_td]:border [&_td]:p-2">

    <ReactMarkdown remarkPlugins={[remarkGfm]}>
      {msg.text}
    </ReactMarkdown>
  </div>
) : (
  <p className="whitespace-pre-wrap">{msg.text}</p>
)}
                  <span
                    className={`block text-[10px] mt-1.5 ${
                      msg.role === 'user' ? 'text-blue-200 text-right' : 'text-slate-400'
                    }`}
                  >
                    {msg.time}
                  </span>
                </div>
                {msg.role === 'user' && (
                  <div className="w-7 h-7 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0 mt-0.5">
                    <UserIcon className="w-4 h-4" />
                  </div>
                )}
              </div>
            ))}

            {isAsking && (
              <div className="flex gap-3 justify-start">
                <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="bg-slate-100 rounded-2xl rounded-tl-none p-3 text-xs text-slate-500 flex items-center gap-2 border border-slate-200/60">
                  <span className="w-2 h-2 rounded-full bg-blue-500 animate-bounce"></span>
                  <span className="w-2 h-2 rounded-full bg-blue-500 animate-bounce [animation-delay:0.2s]"></span>
                  <span className="w-2 h-2 rounded-full bg-blue-500 animate-bounce [animation-delay:0.4s]"></span>
                  <span>Scanning catalog & drafting recommendation...</span>
                </div>
              </div>
            )}
          </div>

          {/* Quick Prompts Pills */}
          <div className="p-3 border-t border-slate-100 bg-slate-50/50">
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1">
              <Lightbulb className="w-3 h-3 text-amber-500" /> Suggested Prompts
            </p>
            <div className="flex flex-wrap gap-1.5">
              {quickPrompts.map((qp, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendMessage(qp)}
                  className="text-[11px] px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 hover:border-blue-400 hover:text-blue-600 transition-colors text-left"
                >
                  {qp}
                </button>
              ))}
            </div>
          </div>

          {/* Input Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
          >
            <input
              type="text"
              value={inputQuery}
              onChange={(e) => setInputQuery(e.target.value)}
              placeholder="Ask SmartLib AI (e.g., 'What book should I read for Operating Systems?')..."
              className="flex-1 text-xs px-3.5 py-2.5 bg-slate-50 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
            />
            <button
              type="submit"
              disabled={isAsking || !inputQuery.trim()}
              className="p-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50 transition-all active:scale-95 shadow-sm"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>

        </div>

      </div>

    </div>
  );
};
