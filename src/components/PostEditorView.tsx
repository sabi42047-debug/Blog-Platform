import { ArrowLeft } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { EDITORIAL_GALLERY, Post } from '../types';

interface PostEditorViewProps {
  initialPost?: Post | null;
  onCancel: () => void;
  onSave: (payload: {
    title: string;
    subtitle: string;
    category: string;
    cover_image: string;
    content: string;
  }) => Promise<void>;
}

const POST_CATEGORIES = ['Technology', 'Design', 'Culture', 'Craft', 'Essays'];

export function PostEditorView({ initialPost, onCancel, onSave }: PostEditorViewProps) {
  const [title, setTitle] = useState(initialPost?.title || '');
  const [subtitle, setSubtitle] = useState(initialPost?.subtitle || '');
  const [category, setCategory] = useState(initialPost?.category || 'Essays');
  const [coverImage, setCoverImage] = useState(initialPost?.cover_image || '');
  const [content, setContent] = useState(initialPost?.content || '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const stats = useMemo(() => {
    const words = content.trim().split(/\s+/).filter(Boolean).length;
    const readTime = Math.max(1, Math.ceil(words / 200));
    return { words, readTime };
  }, [content]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (title.trim().length < 3) {
      setError('Please enter a headline of at least 3 characters.');
      return;
    }
    if (content.trim().length < 20) {
      setError('Essay body must be at least 20 characters.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        title: title.trim(),
        subtitle: subtitle.trim(),
        category,
        cover_image: coverImage.trim(),
        content: content.trim(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save essay.');
      setSaving(false);
    }
  }

  return (
    <main className="max-w-3xl mx-auto px-5 sm:px-8 pt-8 pb-24">
      <div className="flex items-center justify-between gap-4 pb-6 border-b border-stone-200">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Cancel
        </button>

        <div className="flex items-center gap-4">
          <span className="text-xs text-stone-500 tabular-nums hidden sm:inline">
            {stats.words} words · {stats.readTime} min read
          </span>
          <button
            type="submit"
            form="post-editor-form"
            disabled={saving}
            className="px-4 py-2 text-sm font-medium text-white bg-[#1E3A8A] hover:bg-[#172554] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
          >
            {saving ? 'Saving...' : initialPost ? 'Save changes' : 'Publish essay'}
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-6 px-4 py-3 text-sm text-red-900 bg-red-50 border border-red-200 rounded-lg"
        >
          {error}
        </div>
      )}

      <form id="post-editor-form" onSubmit={handleSubmit} className="mt-8 space-y-6">
        <div>
          <label htmlFor="post-category" className="block text-xs font-medium text-stone-600 mb-2">
            Department
          </label>
          <div className="flex flex-wrap gap-2" id="post-category">
            {POST_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                  category === cat
                    ? 'bg-stone-900 text-white'
                    : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="post-title" className="block text-xs font-medium text-stone-600 mb-1.5">
            Headline
          </label>
          <input
            id="post-title"
            type="text"
            required
            maxLength={160}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Write a clear, memorable title..."
            className="w-full px-4 py-3 font-editorial text-2xl sm:text-3xl font-medium bg-white border border-stone-300 rounded-xl text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#1E3A8A]"
          />
        </div>

        <div>
          <label htmlFor="post-subtitle" className="block text-xs font-medium text-stone-600 mb-1.5">
            Deck / Subtitle (optional)
          </label>
          <input
            id="post-subtitle"
            type="text"
            maxLength={280}
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            placeholder="A one-sentence summary introducing the essay..."
            className="w-full px-4 py-2.5 text-base bg-white border border-stone-300 rounded-xl text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-[#1E3A8A]"
          />
        </div>

        <div>
          <label htmlFor="post-cover" className="block text-xs font-medium text-stone-600 mb-2">
            Cover photograph (optional)
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 mb-3">
            <button
              type="button"
              onClick={() => setCoverImage('')}
              className={`h-16 rounded-lg border text-xs font-medium flex items-center justify-center cursor-pointer transition-colors ${
                coverImage === ''
                  ? 'border-[#1E3A8A] bg-[#1E3A8A]/5 text-[#1E3A8A]'
                  : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
              }`}
            >
              Text only
            </button>
            {EDITORIAL_GALLERY.map((item) => (
              <button
                key={item.url}
                type="button"
                onClick={() => setCoverImage(item.url)}
                className={`relative h-16 rounded-lg overflow-hidden border cursor-pointer transition-all ${
                  coverImage === item.url
                    ? 'border-[#1E3A8A] ring-2 ring-[#1E3A8A]/30'
                    : 'border-stone-200 opacity-80 hover:opacity-100'
                }`}
              >
                <img
                  src={item.url}
                  alt={item.label}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <span className="sr-only">{item.label}</span>
              </button>
            ))}
          </div>

          <input
            id="post-cover"
            type="text"
            maxLength={500}
            value={coverImage}
            onChange={(e) => setCoverImage(e.target.value)}
            placeholder="Or paste an https:// image URL..."
            className="w-full px-3.5 py-2 text-xs bg-white border border-stone-200 rounded-lg text-stone-700 placeholder:text-stone-400 focus:outline-none focus:border-[#1E3A8A]"
          />
        </div>

        <div>
          <label htmlFor="post-content" className="block text-xs font-medium text-stone-600 mb-1.5">
            Essay manuscript (separate paragraphs with blank lines)
          </label>
          <textarea
            id="post-content"
            required
            rows={14}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Begin writing your essay here..."
            className="w-full px-4 py-3.5 text-[16px] leading-relaxed bg-white border border-stone-300 rounded-xl text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#1E3A8A] resize-y"
          />
        </div>
      </form>
    </main>
  );
}
