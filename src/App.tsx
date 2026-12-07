import { useCallback, useEffect, useState } from 'react';
import { api } from './api';
import { AuthModal } from './components/AuthModal';
import { FeedView } from './components/FeedView';
import { Navbar } from './components/Navbar';
import { PostDetailView } from './components/PostDetailView';
import { PostEditorView } from './components/PostEditorView';
import { CategoryOption, Comment, Post, User } from './types';

type ViewMode =
  | { type: 'feed' }
  | { type: 'post'; postId: number }
  | { type: 'editor'; post: Post | null };

export default function App() {
  // Auth token kept strictly in React memory for session security
  const [token, setToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');
  const [authContextMessage, setAuthContextMessage] = useState<string | undefined>(undefined);

  // Navigation & filter state
  const [view, setView] = useState<ViewMode>({ type: 'feed' });
  const [activeCategory, setActiveCategory] = useState<CategoryOption>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [myPostsOnly, setMyPostsOnly] = useState(false);

  // Feed data
  const [posts, setPosts] = useState<Post[]>([]);
  const [feedLoading, setFeedLoading] = useState(true);
  const [feedError, setFeedError] = useState<string | null>(null);

  // Selected post detail data
  const [activePost, setActivePost] = useState<Post | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const loadPosts = useCallback(async () => {
    setFeedLoading(true);
    setFeedError(null);
    try {
      const res = await api.listPosts({
        category: myPostsOnly ? undefined : activeCategory,
        q: searchQuery,
        author: myPostsOnly && currentUser ? currentUser.username : undefined,
      });
      setPosts(res.posts);
    } catch (err) {
      setFeedError(err instanceof Error ? err.message : 'Unable to load essays.');
    } finally {
      setFeedLoading(false);
    }
  }, [activeCategory, searchQuery, myPostsOnly, currentUser]);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  const openPostDetail = useCallback(async (postId: number) => {
    setView({ type: 'post', postId });
    setDetailLoading(true);
    setDetailError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    try {
      const res = await api.getPost(postId);
      setActivePost(res.post);
      setComments(res.comments);
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : 'Unable to load essay.');
      setActivePost(null);
      setComments([]);
    } finally {
      setDetailLoading(false);
    }
  }, []);

  function handleSelectCategory(category: CategoryOption) {
    setMyPostsOnly(false);
    setActiveCategory(category);
    setView({ type: 'feed' });
  }

  function handleGoHome() {
    setMyPostsOnly(false);
    setActiveCategory('All');
    setSearchQuery('');
    setView({ type: 'feed' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleOpenAuth(mode: 'login' | 'register' = 'login', message?: string) {
    setAuthModalMode(mode);
    setAuthContextMessage(message);
    setAuthModalOpen(true);
  }

  function handleAuthSuccess(newToken: string, user: User) {
    setToken(newToken);
    setCurrentUser(user);
    setAuthContextMessage(undefined);
  }

  function handleSignOut() {
    setToken(null);
    setCurrentUser(null);
    setMyPostsOnly(false);
    if (view.type === 'editor') {
      setView({ type: 'feed' });
    }
  }

  function handleOpenEditor(postToEdit: Post | null = null) {
    if (!token || !currentUser) {
      handleOpenAuth('login', 'Sign in or create an account to write and publish essays.');
      return;
    }
    setView({ type: 'editor', post: postToEdit });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleFilterMyPosts() {
    if (!currentUser) return;
    setMyPostsOnly((prev) => !prev);
    setView({ type: 'feed' });
  }

  async function handleSavePost(payload: {
    title: string;
    subtitle: string;
    category: string;
    cover_image: string;
    content: string;
  }) {
    if (!token) {
      handleOpenAuth('login', 'Please sign in to save your essay.');
      return;
    }

    if (view.type === 'editor' && view.post) {
      const res = await api.updatePost(view.post.id, payload, token);
      await loadPosts();
      await openPostDetail(res.post.id);
    } else {
      const res = await api.createPost(payload, token);
      await loadPosts();
      await openPostDetail(res.post.id);
    }
  }

  async function handleDeletePost(postId: number) {
    if (!token) {
      handleOpenAuth('login', 'Please sign in to delete this essay.');
      return;
    }
    await api.deletePost(postId, token);
    await loadPosts();
    if (view.type === 'post' && view.postId === postId) {
      setView({ type: 'feed' });
      setActivePost(null);
      setComments([]);
    }
  }

  async function handleAddComment(postId: number, body: string) {
    if (!token) {
      handleOpenAuth('login', 'Sign in or create an account to post comments.');
      return;
    }
    const res = await api.createComment(postId, body, token);
    setComments((prev) => [...prev, res.comment]);
    setActivePost((prev) =>
      prev ? { ...prev, comment_count: prev.comment_count + 1 } : prev
    );
    setPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, comment_count: p.comment_count + 1 } : p))
    );
  }

  async function handleDeleteComment(commentId: number) {
    if (!token) return;
    await api.deleteComment(commentId, token);
    setComments((prev) => prev.filter((c) => c.id !== commentId));
    if (activePost) {
      setActivePost({
        ...activePost,
        comment_count: Math.max(0, activePost.comment_count - 1),
      });
      setPosts((prev) =>
        prev.map((p) =>
          p.id === activePost.id
            ? { ...p, comment_count: Math.max(0, p.comment_count - 1) }
            : p
        )
      );
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5] text-stone-900">
      <Navbar
        activeCategory={activeCategory}
        user={currentUser}
        onSelectCategory={handleSelectCategory}
        onGoHome={handleGoHome}
        onOpenAuth={() => handleOpenAuth('login')}
        onOpenEditor={() => handleOpenEditor(null)}
        onSignOut={handleSignOut}
        onFilterMyPosts={handleFilterMyPosts}
      />

      <div className="flex-1">
        {view.type === 'feed' && (
          <FeedView
            posts={posts}
            loading={feedLoading}
            error={feedError}
            activeCategory={activeCategory}
            searchQuery={searchQuery}
            myPostsOnly={myPostsOnly}
            currentUser={currentUser}
            onSelectCategory={handleSelectCategory}
            onSearchChange={setSearchQuery}
            onToggleMyPosts={handleFilterMyPosts}
            onOpenPost={openPostDetail}
            onEditPost={(post) => handleOpenEditor(post)}
            onDeletePost={handleDeletePost}
            onOpenEditor={() => handleOpenEditor(null)}
            onRetry={loadPosts}
          />
        )}

        {view.type === 'post' && (
          <PostDetailView
            post={activePost}
            comments={comments}
            loading={detailLoading}
            error={detailError}
            currentUser={currentUser}
            onBack={() => setView({ type: 'feed' })}
            onEdit={(post) => handleOpenEditor(post)}
            onDeletePost={handleDeletePost}
            onAddComment={handleAddComment}
            onDeleteComment={handleDeleteComment}
            onOpenAuth={() =>
              handleOpenAuth('login', 'Sign in or create an account to comment on essays.')
            }
          />
        )}

        {view.type === 'editor' && (
          <PostEditorView
            initialPost={view.post}
            onCancel={() =>
              view.post ? openPostDetail(view.post.id) : setView({ type: 'feed' })
            }
            onSave={handleSavePost}
          />
        )}
      </div>

      <footer className="border-t border-stone-200 py-8 px-5 sm:px-8">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-500">
          <div className="flex items-center gap-3">
            <span className="font-editorial text-base font-semibold text-stone-900">Folio</span>
            <span aria-hidden="true">·</span>
            <span>Independent essays and reader commentary</span>
          </div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={handleGoHome}
              className="hover:text-stone-900 cursor-pointer"
            >
              Archive
            </button>
            <button
              type="button"
              onClick={() => handleOpenEditor(null)}
              className="hover:text-stone-900 cursor-pointer"
            >
              Write an essay
            </button>
            {!currentUser && (
              <button
                type="button"
                onClick={() => handleOpenAuth('register')}
                className="hover:text-stone-900 cursor-pointer"
              >
                Create account
              </button>
            )}
          </div>
        </div>
      </footer>

      <AuthModal
        isOpen={authModalOpen}
        initialMode={authModalMode}
        contextMessage={authContextMessage}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={handleAuthSuccess}
      />
    </div>
  );
}
