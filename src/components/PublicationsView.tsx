import React, { useState } from 'react';
import {
  PenTool,
  FileText,
  Heart,
  BookOpen,
  Plus,
  X,
  Share2,
  Tag,
  Clock,
  Sparkles,
  Send,
  GraduationCap
} from 'lucide-react';
import { Publication, User } from '../types';

interface PublicationsViewProps {
  currentUser: User;
  publications: Publication[];
  onPublishNew: (pub: {
    title: string;
    type: 'article' | 'case_study' | 'summary' | 'notes';
    abstract: string;
    content: string;
    tags: string[];
  }) => Promise<void>;
  onLikePublication: (id: string) => Promise<void>;
}

export const PublicationsView: React.FC<PublicationsViewProps> = ({
  currentUser,
  publications,
  onPublishNew,
  onLikePublication,
}) => {
  const [selectedPub, setSelectedPub] = useState<Publication | null>(null);
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [filterType, setFilterType] = useState<string>('all');

  // Form state
  const [title, setTitle] = useState('');
  const [type, setType] = useState<'article' | 'case_study' | 'summary' | 'notes'>('article');
  const [abstract, setAbstract] = useState('');
  const [content, setContent] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const filteredPubs = filterType === 'all'
    ? publications
    : publications.filter(p => p.type === filterType);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !abstract.trim() || !content.trim()) return;

    setIsSubmitting(true);
    const tags = tagsInput
      ? tagsInput.split(',').map(s => s.trim()).filter(Boolean)
      : ['Academic'];

    await onPublishNew({
      title,
      type,
      abstract,
      content,
      tags,
    });

    setTitle('');
    setAbstract('');
    setContent('');
    setTagsInput('');
    setIsSubmitting(false);
    setShowPublishModal(false);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs font-semibold border border-blue-400/30 mb-2">
            <GraduationCap className="w-3.5 h-3.5" />
            Student Academic E-Library
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Peer Publications & Research Case Studies
          </h1>
          <p className="text-slate-300 text-xs sm:text-sm mt-1 max-w-xl">
            Publish your engineering summaries, architectural teardowns, and semester case studies to the university repository.
          </p>
        </div>

        <button
          onClick={() => setShowPublishModal(true)}
          className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-lg shadow-blue-600/30 transition-all active:scale-95 shrink-0"
        >
          <PenTool className="w-4 h-4" />
          <span>Publish Paper / Notes</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto">
        {[
          { id: 'all', label: 'All Publications' },
          { id: 'case_study', label: 'Case Studies' },
          { id: 'article', label: 'Articles' },
          { id: 'summary', label: 'Book Summaries' },
          { id: 'notes', label: 'Study Notes' },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setFilterType(tab.id)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
              filterType === tab.id
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Publications Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filteredPubs.map(pub => {
          const hasLiked = pub.likedBy.includes(currentUser.id);

          return (
            <div
              key={pub.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md hover:border-blue-300 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 uppercase tracking-wider">
                    {pub.type.replace('_', ' ')}
                  </span>
                  <span className="text-xs text-slate-400 flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {pub.readingTimeMin} min read
                  </span>
                </div>

                <h3
                  onClick={() => setSelectedPub(pub)}
                  className="font-bold text-base text-slate-900 mt-2 line-clamp-2 hover:text-blue-600 cursor-pointer leading-snug"
                >
                  {pub.title}
                </h3>

                <p className="text-xs text-slate-500 mt-1">
                  by <strong className="text-slate-800">{pub.authorName}</strong> • {pub.authorDept}
                </p>

                <p className="text-xs text-slate-600 mt-3 line-clamp-3 leading-relaxed">
                  {pub.abstract}
                </p>

                {/* Tags */}
                <div className="mt-3 flex flex-wrap gap-1">
                  {pub.tags.map(t => (
                    <span key={t} className="text-[10px] font-medium px-2 py-0.5 rounded bg-blue-50 text-blue-700">
                      #{t}
                    </span>
                  ))}
                </div>
              </div>

              {/* Action Footer */}
              <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <button
                  onClick={() => onLikePublication(pub.id)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg transition-colors ${
                    hasLiked ? 'text-rose-600 bg-rose-50 font-bold' : 'text-slate-500 hover:text-rose-600'
                  }`}
                >
                  <Heart className={`w-3.5 h-3.5 ${hasLiked ? 'fill-rose-600' : ''}`} />
                  <span>{pub.likes} peer upvotes</span>
                </button>

                <button
                  onClick={() => setSelectedPub(pub)}
                  className="font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1"
                >
                  Read Paper →
                </button>
              </div>

            </div>
          );
        })}
      </div>

      {/* Read Publication Modal */}
      {selectedPub && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6">
          <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-8 p-6 sm:p-8 animate-in zoom-in-95 duration-150 max-h-[85vh] flex flex-col">
            <button
              onClick={() => setSelectedPub(null)}
              className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="overflow-y-auto pr-2 space-y-4 flex-1">
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 uppercase">
                {selectedPub.type.replace('_', ' ')}
              </span>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 leading-tight">
                {selectedPub.title}
              </h2>
              <div className="text-xs text-slate-500 pb-3 border-b border-slate-100 flex items-center justify-between">
                <span>Author: {selectedPub.authorName} ({selectedPub.authorDept})</span>
                <span>{new Date(selectedPub.createdAt).toLocaleDateString()}</span>
              </div>

              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs text-slate-700 leading-relaxed italic">
                <strong>Abstract:</strong> {selectedPub.abstract}
              </div>

              <div className="text-xs sm:text-sm text-slate-800 leading-relaxed whitespace-pre-line space-y-2">
                {selectedPub.content}
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
              <button
                onClick={() => onLikePublication(selectedPub.id)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 text-rose-600 font-bold text-xs"
              >
                <Heart className="w-4 h-4 fill-rose-600" />
                <span>{selectedPub.likes} Upvotes</span>
              </button>
              <button
                onClick={() => setSelectedPub(null)}
                className="px-4 py-1.5 rounded-xl bg-slate-900 text-white font-semibold text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Publish New Article Modal */}
      {showPublishModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6">
          <div className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-8 p-6 animate-in zoom-in-95 duration-150">
            <button
              onClick={() => setShowPublishModal(false)}
              className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>

            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <PenTool className="w-5 h-5 text-blue-600" />
              Publish to SmartLib E-Library
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Submissions are published under your campus profile: {currentUser.name} ({currentUser.studentId})
            </p>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Paper / Study Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Performance Benchmarking of B-Trees vs LSM-Trees in Storage Engines"
                  required
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Publication Type</label>
                  <select
                    value={type}
                    onChange={(e: any) => setType(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="article">Academic Article</option>
                    <option value="case_study">Case Study</option>
                    <option value="summary">Book Summary & Review</option>
                    <option value="notes">Course Revision Notes</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Tags (Comma separated)</label>
                  <input
                    type="text"
                    value={tagsInput}
                    onChange={(e) => setTagsInput(e.target.value)}
                    placeholder="Databases, Storage, Algorithms"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Executive Abstract (2-3 sentences)</label>
                <textarea
                  value={abstract}
                  onChange={(e) => setAbstract(e.target.value)}
                  placeholder="Summarize the core problem statement, methodologies applied, and primary conclusion..."
                  rows={2}
                  required
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Full Content / Analysis</label>
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Detail your findings, code blocks, reference books from the library catalog, and experimental conclusions..."
                  rows={6}
                  required
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 leading-relaxed font-sans"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowPublishModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold disabled:opacity-50 flex items-center gap-1.5 shadow-sm"
                >
                  <Send className="w-3.5 h-3.5" />
                  {isSubmitting ? 'Publishing...' : 'Publish to SmartLib'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
