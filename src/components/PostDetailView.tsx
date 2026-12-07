import { ArrowLeft, MessageSquare, Pencil, Trash2 } from 'lucide-react';
import React, { useState } from 'react';
import { Comment, Post, User } from '../types';
import { EditorialImage } from './EditorialImage';

interface PostDetailViewProps {
  post: Post | null;
  comments: Comment[];
  loading: boolean;
  error: string | null;
  currentUser: User | null;
  onBack: () => void;
  onEdit: (post: Post) => void;
  onDeletePost: (postId: number) => Promise<void>;
  onAddComment: (postId: number, body: string) => Promise<void>;
  onDeleteComment: (commentId: number) => Promise<void>;
  onOpenAuth: () => void;
}

function formatDateTime(iso: string): string {
  const normalized = iso.includes('T') ? iso : `${iso.replace(' ', 'T')}Z`;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
}

export function PostDetailView({
  post,
  comments,
  loading,
  error,
  currentUser,
  onBack,
  onEdit,
  onDeletePost,
  onAddComment,
  onDeleteComment,
  onOpenAuth,
}: PostDetailViewProps) {
  const [commentBody, setCommentBody] = useState('');
  const [commentError, setCommentError] = useState<string | null>(null);
  const [submittingComment, setSubmittingComment] = useState(false);
  const [confirmDeletePost, setConfirmDeletePost] = useState(false);
  const [deletingPost, setDeletingPost] = useState(false);
  const [deletingCommentId, setDeletingCommentId] = useState<number | null>(null);

  if (loading) {
    return (
      <main className="max-w-3xl mx-auto px-5 sm:px-8 py-16 text-center text-sm text-stone-500">
        Loading essay...
      </main>
    );
  }

  if (error || !post) {
    return (
      <main className="max-w-3xl mx-auto px-5 sm:px-8 py-16 text-center">
        <p className="text-sm text-red-800 mb-4">{error || 'Essay not found.'}</p>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-stone-900 rounded-lg hover:bg-stone-800 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to publication
        </button>
      </main>
    );
  }

  const isAuthor = currentUser?.id === post.author_id;
  const paragraphs = post.content
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  async function handleCommentSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!post) return;
    const trimmed = commentBody.trim();
    if (trimmed.length < 2) {
      setCommentError('Please write at least 2 characters.');
      return;
    }

    setCommentError(null);
    setSubmittingComment(true);
    try {
      await onAddComment(post.id, trimmed);
      setCommentBody('');
    } catch (err) {
      setCommentError(err instanceof Error ? err.message : 'Unable to post comment.');
    } finally {
      setSubmittingComment(false);
    }
  }

  async function handleDeleteCurrentPost() {
    if (!post) return;
    setDeletingPost(true);
    try {
      await onDeletePost(post.id);
    } finally {
      setDeletingPost(false);
    }
  }

  async function handleDeleteComment(commentId: number) {
    setDeletingCommentId(commentId);
    try {
      await onDeleteComment(commentId);
    } finally {
      setDeletingCommentId(null);
    }
  }

  return (
    <main className="max-w-4xl mx-auto px-5 sm:px-8 pt-8 pb-24">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900 mb-8 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        All essays
      </button>

      <article>
        {/* Editorial Article Header */}
        <header className="max-w-2xl mx-auto">
          <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 tabular-nums">
            <span className="font-semibold text-[#1E3A8A]">{post.category}</span>
            <span aria-hidden="true">·</span>
            <span>{formatDateTime(post.created_at)}</span>
            <span aria-hidden="true">·</span>
            <span>{post.read_time} min read</span>
          </div>

          <h1
            className="font-editorial text-3xl sm:text-5xl font-medium leading-[1.1] tracking-tight text-stone-900 mt-4"
            style={{ textWrap: 'balance' }}
          >
            {post.title}
          </h1>

          {post.subtitle && (
            <p className="text-lg text-stone-600 leading-relaxed mt-4">{post.subtitle}</p>
          )}

          <div className="mt-6 pt-5 border-t border-stone-200 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-stone-200 text-stone-700 text-xs font-semibold flex items-center justify-center shrink-0">
                {getInitials(post.author_name)}
              </div>
              <div>
                <div className="text-sm font-semibold text-stone-900">{post.author_name}</div>
                <div className="text-xs text-stone-500">@{post.author_username}</div>
              </div>
            </div>

            {isAuthor && (
              <div className="flex items-center gap-3">
                {!confirmDeletePost ? (
                  <>
                    <button
                      type="button"
                      onClick={() => onEdit(post)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-stone-700 border border-stone-300 rounded-lg hover:bg-stone-100 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeletePost(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 border border-red-200 rounded-lg hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Delete
                    </button>
                  </>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={deletingPost}
                      onClick={handleDeleteCurrentPost}
                      className="px-3 py-1.5 text-xs font-medium text-white bg-red-700 hover:bg-red-800 rounded-lg cursor-pointer"
                    >
                      {deletingPost ? 'Deleting...' : 'Confirm delete'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeletePost(false)}
                      className="px-3 py-1.5 text-xs font-medium text-stone-600 hover:text-stone-900 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </header>

        {/* Cover Figure */}
        {post.cover_image && (
          <figure className="my-10 max-w-3xl mx-auto">
            <div className="aspect-[16/9] rounded-xl overflow-hidden bg-stone-200">
              <EditorialImage
                src={post.cover_image}
                alt={post.title}
                titleFallback={post.title}
                category={post.category}
              />
            </div>
            <figcaption className="text-xs font-editorial italic text-stone-500 mt-2.5 text-center">
              Fig. 1 — {post.title}
            </figcaption>
          </figure>
        )}

        {/* Long-Form Reading Column */}
        <div className="max-w-2xl mx-auto mt-8 space-y-6 text-[17px] leading-[1.8] text-stone-800">
          {paragraphs.map((paragraph, index) => (
            <p
              key={index}
              className={index === 0 ? 'editorial-dropcap whitespace-pre-line' : 'whitespace-pre-line'}
            >
              {paragraph}
            </p>
          ))}
        </div>

        {/* Author Colophon */}
        {post.author_bio && (
          <aside className="max-w-2xl mx-auto mt-12 py-6 border-t border-b border-stone-200">
            <div className="text-xs font-medium text-stone-500">About the author</div>
            <div className="font-editorial text-lg font-medium text-stone-900 mt-1">
              {post.author_name}
            </div>
            <p className="text-sm text-stone-600 mt-1 leading-relaxed">{post.author_bio}</p>
          </aside>
        )}
      </article>

      {/* Comment Section */}
      <section id="comments" className="max-w-2xl mx-auto mt-14">
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-editorial text-2xl font-medium text-stone-900">Discussion</h2>
          <span className="inline-flex items-center gap-1.5 text-sm text-stone-500 tabular-nums">
            <MessageSquare className="w-4 h-4" aria-hidden="true" />
            {comments.length} {comments.length === 1 ? 'comment' : 'comments'}
          </span>
        </div>

        {currentUser ? (
          <form onSubmit={handleCommentSubmit} className="mb-10">
            <label htmlFor="comment-composer" className="sr-only">
              Write a comment
            </label>
            <textarea
              id="comment-composer"
              rows={3}
              maxLength={2000}
              value={commentBody}
              onChange={(e) => setCommentBody(e.target.value)}
              placeholder={`Share your thoughts as ${currentUser.name}...`}
              className="w-full px-4 py-3 text-sm bg-white border border-stone-300 rounded-xl text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#1E3A8A] resize-y"
            />
            {commentError && (
              <p role="alert" className="text-xs text-red-700 mt-2">
                {commentError}
              </p>
            )}
            <div className="mt-3 flex items-center justify-between">
              <span className="text-xs text-stone-400 tabular-nums">
                {commentBody.length} / 2000
              </span>
              <button
                type="submit"
                disabled={submittingComment || commentBody.trim().length < 2}
                className="px-4 py-2 text-sm font-medium text-white bg-[#1E3A8A] hover:bg-[#172554] disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
              >
                {submittingComment ? 'Posting...' : 'Post comment'}
              </button>
            </div>
          </form>
        ) : (
          <div className="mb-10 p-6 bg-white border border-stone-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-stone-900">Join the reader discussion</h3>
              <p className="text-xs text-stone-600 mt-1">
                Sign in or create an account to leave commentary on this essay.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenAuth}
              className="px-4 py-2 text-sm font-medium text-white bg-[#1E3A8A] hover:bg-[#172554] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign in to comment
            </button>
          </div>
        )}

        {comments.length === 0 ? (
          <p className="text-sm text-stone-500 py-8 border-t border-stone-200">
            No comments yet. Start the conversation above.
          </p>
        ) : (
          <div className="divide-y divide-stone-200 border-t border-stone-200">
            {comments.map((comment) => {
              const canDelete = currentUser?.id === comment.author_id;
              return (
                <div key={comment.id} className="py-5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-full bg-stone-200 text-stone-700 text-[11px] font-semibold flex items-center justify-center shrink-0">
                        {getInitials(comment.author_name)}
                      </div>
                      <div className="text-xs text-stone-500">
                        <span className="font-semibold text-stone-900">{comment.author_name}</span>
                        <span className="mx-1.5" aria-hidden="true">
                          ·
                        </span>
                        <span>@{comment.author_username}</span>
                        <span className="mx-1.5" aria-hidden="true">
                          ·
                        </span>
                        <span className="tabular-nums">{formatDateTime(comment.created_at)}</span>
                      </div>
                    </div>

                    {canDelete && (
                      <button
                        type="button"
                        disabled={deletingCommentId === comment.id}
                        onClick={() => handleDeleteComment(comment.id)}
                        className="text-xs text-stone-500 hover:text-red-700 cursor-pointer"
                      >
                        {deletingCommentId === comment.id ? 'Removing...' : 'Delete'}
                      </button>
                    )}
                  </div>
                  <p className="text-sm text-stone-800 leading-relaxed mt-2.5 pl-9 whitespace-pre-line">
                    {comment.body}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
