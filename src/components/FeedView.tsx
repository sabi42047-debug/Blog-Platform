import { ArrowRight, MessageSquare, Pencil, Search, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { CategoryOption, Post, User } from '../types';
import { EditorialImage } from './EditorialImage';

interface FeedViewProps {
  posts: Post[];
  loading: boolean;
  error: string | null;
  activeCategory: CategoryOption;
  searchQuery: string;
  myPostsOnly: boolean;
  currentUser: User | null;
  onSelectCategory: (cat: CategoryOption) => void;
  onSearchChange: (q: string) => void;
  onToggleMyPosts: () => void;
  onOpenPost: (postId: number) => void;
  onEditPost: (post: Post) => void;
  onDeletePost: (postId: number) => Promise<void>;
  onOpenEditor: () => void;
  onRetry: () => void;
}

const CATEGORIES: CategoryOption[] = ['All', 'Technology', 'Design', 'Culture', 'Craft', 'Essays'];

function formatDate(iso: string): string {
  const normalized = iso.includes('T') ? iso : `${iso.replace(' ', 'T')}Z`;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function getExcerpt(post: Post): string {
  if (post.subtitle?.trim()) return post.subtitle.trim();
  const firstParagraph = post.content.split(/\n\s*\n/)[0] || post.content;
  return firstParagraph.length > 160 ? `${firstParagraph.slice(0, 157)}...` : firstParagraph;
}

export function FeedView({
  posts,
  loading,
  error,
  activeCategory,
  searchQuery,
  myPostsOnly,
  currentUser,
  onSelectCategory,
  onSearchChange,
  onToggleMyPosts,
  onOpenPost,
  onEditPost,
  onDeletePost,
  onOpenEditor,
  onRetry,
}: FeedViewProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const isDefaultFrontPage = activeCategory === 'All' && !searchQuery.trim() && !myPostsOnly;
  const leadPost = isDefaultFrontPage && posts.length > 0 ? posts[0] : null;
  const featurePosts = isDefaultFrontPage && posts.length > 1 ? posts.slice(1, 4) : [];
  const archivePosts = isDefaultFrontPage ? posts.slice(4) : posts;

  async function handleConfirmDelete(id: number) {
    setDeletingId(id);
    try {
      await onDeletePost(id);
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <main className="max-w-6xl mx-auto px-5 sm:px-8 pb-20">
      {/* Editorial Front-Page Lead Split */}
      {!loading && !error && leadPost && (
        <section className="pt-10 pb-12 border-b border-stone-200">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-between py-1">
              <div>
                <div className="flex items-center gap-2 text-xs text-stone-500 tabular-nums">
                  <span className="font-semibold text-[#1E3A8A]">{leadPost.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatDate(leadPost.created_at)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{leadPost.read_time} min read</span>
                </div>

                <h1
                  onClick={() => onOpenPost(leadPost.id)}
                  className="font-editorial text-3xl sm:text-4xl lg:text-[2.6rem] font-medium leading-[1.12] tracking-tight text-stone-900 mt-4 cursor-pointer hover:text-[#1E3A8A] transition-colors"
                  style={{ textWrap: 'balance' }}
                >
                  {leadPost.title}
                </h1>

                <p className="text-base text-stone-600 leading-relaxed mt-4">
                  {getExcerpt(leadPost)}
                </p>
              </div>

              <div className="mt-8 pt-6 border-t border-stone-200/80 flex items-center justify-between gap-4">
                <div className="text-xs text-stone-600 tabular-nums">
                  <span className="font-medium text-stone-900">{leadPost.author_name}</span>
                  <span className="mx-2 text-stone-400" aria-hidden="true">
                    ·
                  </span>
                  <span>
                    {leadPost.comment_count}{' '}
                    {leadPost.comment_count === 1 ? 'comment' : 'comments'}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenPost(leadPost.id)}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1E3A8A] hover:text-[#172554] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Read essay
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div
              onClick={() => onOpenPost(leadPost.id)}
              className="lg:col-span-7 aspect-[16/9] lg:aspect-auto lg:min-h-[380px] rounded-xl overflow-hidden bg-stone-200 cursor-pointer group"
            >
              <EditorialImage
                src={leadPost.cover_image}
                alt={leadPost.title}
                titleFallback={leadPost.title}
                category={leadPost.category}
                className="transition-transform duration-300 group-hover:scale-[1.015]"
              />
            </div>
          </div>
        </section>
      )}

      {/* Secondary Feature Triad */}
      {!loading && !error && featurePosts.length > 0 && (
        <section className="py-12 border-b border-stone-200">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {featurePosts.map((post) => (
              <article key={post.id} className="flex flex-col justify-between group">
                <div>
                  <div
                    onClick={() => onOpenPost(post.id)}
                    className="aspect-[4/3] rounded-xl overflow-hidden bg-stone-200 mb-4 cursor-pointer"
                  >
                    <EditorialImage
                      src={post.cover_image}
                      alt={post.title}
                      titleFallback={post.title}
                      category={post.category}
                      className="transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  </div>

                  <div className="flex items-center gap-2 text-xs text-stone-500 tabular-nums">
                    <span className="font-medium text-stone-700">{post.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatDate(post.created_at)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{post.read_time} min read</span>
                  </div>

                  <h2
                    onClick={() => onOpenPost(post.id)}
                    className="font-editorial text-xl font-medium leading-snug text-stone-900 mt-2 cursor-pointer group-hover:text-[#1E3A8A] transition-colors"
                    style={{ textWrap: 'balance' }}
                  >
                    {post.title}
                  </h2>

                  <p className="text-sm text-stone-600 leading-relaxed mt-2 line-clamp-2">
                    {getExcerpt(post)}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-stone-200/70 flex items-center justify-between text-xs text-stone-500 tabular-nums">
                  <span className="text-stone-700 font-medium truncate">{post.author_name}</span>
                  <span className="inline-flex items-center gap-1 shrink-0">
                    <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                    {post.comment_count}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Workspace Filter & Search Toolbar */}
      <section className="pt-10 pb-6 border-b border-stone-200">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            {CATEGORIES.map((category) => {
              const active = activeCategory === category && !myPostsOnly;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => onSelectCategory(category)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-stone-900 text-white'
                      : 'text-stone-600 hover:text-stone-900 hover:bg-stone-200/60'
                  }`}
                >
                  {category}
                </button>
              );
            })}

            {currentUser && (
              <button
                type="button"
                onClick={onToggleMyPosts}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  myPostsOnly
                    ? 'bg-[#1E3A8A] text-white'
                    : 'text-stone-600 hover:text-stone-900 hover:bg-stone-200/60'
                }`}
              >
                My Essays
              </button>
            )}
          </div>

          <div className="relative w-full lg:w-72">
            <Search
              className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search essays or authors..."
              aria-label="Search essays or authors"
              className="w-full pl-9 pr-8 py-2 text-sm bg-white border border-stone-200 rounded-lg text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#1E3A8A]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Archive / Filtered List */}
      <section className="pt-4">
        {loading && (
          <div className="py-16 text-center text-sm text-stone-500">Loading publication...</div>
        )}

        {!loading && error && (
          <div className="py-14 text-center">
            <p className="text-sm text-red-800 mb-3">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="px-4 py-2 text-xs font-medium bg-stone-900 text-white rounded-lg hover:bg-stone-800 cursor-pointer"
            >
              Try again
            </button>
          </div>
        )}

        {!loading && !error && posts.length === 0 && (
          <div className="py-16 text-center max-w-md mx-auto">
            <h3 className="font-editorial text-xl font-medium text-stone-900">
              {myPostsOnly ? 'You have not published an essay yet' : 'No matching essays found'}
            </h3>
            <p className="text-sm text-stone-600 mt-2">
              {myPostsOnly
                ? 'Start a fresh draft to share your perspective with readers.'
                : 'Try adjusting your category filter or search terms.'}
            </p>
            {myPostsOnly && (
              <button
                type="button"
                onClick={onOpenEditor}
                className="mt-5 px-4 py-2 text-sm font-medium text-white bg-[#1E3A8A] hover:bg-[#172554] rounded-lg cursor-pointer"
              >
                Write your first essay
              </button>
            )}
          </div>
        )}

        {!loading && !error && archivePosts.length > 0 && (
          <div className="divide-y divide-stone-200">
            {archivePosts.map((post) => {
              const isOwner = currentUser?.id === post.author_id;
              return (
                <article
                  key={post.id}
                  className="py-7 flex flex-col sm:flex-row sm:items-center justify-between gap-6"
                >
                  <div className="max-w-2xl">
                    <div className="flex items-center gap-2 text-xs text-stone-500 tabular-nums">
                      <span className="font-medium text-stone-700">{post.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatDate(post.created_at)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{post.read_time} min read</span>
                    </div>

                    <h3
                      onClick={() => onOpenPost(post.id)}
                      className="font-editorial text-xl sm:text-2xl font-medium text-stone-900 mt-1.5 cursor-pointer hover:text-[#1E3A8A] transition-colors"
                      style={{ textWrap: 'balance' }}
                    >
                      {post.title}
                    </h3>

                    <p className="text-sm text-stone-600 leading-relaxed mt-2 line-clamp-2">
                      {getExcerpt(post)}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-stone-500 tabular-nums">
                      <span className="font-medium text-stone-800">{post.author_name}</span>
                      <span className="inline-flex items-center gap-1">
                        <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                        {post.comment_count}{' '}
                        {post.comment_count === 1 ? 'comment' : 'comments'}
                      </span>

                      {isOwner && confirmDeleteId !== post.id && (
                        <div className="flex items-center gap-3 ml-2">
                          <button
                            type="button"
                            onClick={() => onEditPost(post)}
                            className="inline-flex items-center gap-1 text-stone-600 hover:text-[#1E3A8A] font-medium cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(post.id)}
                            className="inline-flex items-center gap-1 text-stone-600 hover:text-red-700 font-medium cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            Delete
                          </button>
                        </div>
                      )}

                      {isOwner && confirmDeleteId === post.id && (
                        <div className="flex items-center gap-2 ml-2">
                          <button
                            type="button"
                            disabled={deletingId === post.id}
                            onClick={() => handleConfirmDelete(post.id)}
                            className="px-2.5 py-1 text-xs font-medium text-white bg-red-700 hover:bg-red-800 rounded cursor-pointer"
                          >
                            {deletingId === post.id ? 'Deleting...' : 'Confirm delete'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2.5 py-1 text-xs font-medium text-stone-700 hover:text-stone-900 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {post.cover_image && (
                    <div
                      onClick={() => onOpenPost(post.id)}
                      className="w-full sm:w-44 aspect-[4/3] rounded-lg overflow-hidden bg-stone-200 shrink-0 cursor-pointer"
                    >
                      <EditorialImage
                        src={post.cover_image}
                        alt={post.title}
                        titleFallback={post.title}
                        category={post.category}
                      />
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
