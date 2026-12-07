import { CategoryOption, User } from '../types';

interface NavbarProps {
  activeCategory: CategoryOption;
  user: User | null;
  onSelectCategory: (category: CategoryOption) => void;
  onGoHome: () => void;
  onOpenAuth: () => void;
  onOpenEditor: () => void;
  onSignOut: () => void;
  onFilterMyPosts: () => void;
}

export function Navbar({
  activeCategory,
  user,
  onSelectCategory,
  onGoHome,
  onOpenAuth,
  onOpenEditor,
  onSignOut,
  onFilterMyPosts,
}: NavbarProps) {
  const navCategories: { label: string; value: CategoryOption }[] = [
    { label: 'Latest', value: 'All' },
    { label: 'Technology', value: 'Technology' },
    { label: 'Design', value: 'Design' },
    { label: 'Culture', value: 'Culture' },
  ];

  return (
    <header className="sticky top-0 z-30 bg-[#FBF9F5]/95 backdrop-blur-sm border-b border-stone-200">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={onGoHome}
          className="font-editorial text-2xl font-semibold tracking-tight text-stone-900 whitespace-nowrap shrink-0 hover:text-[#1E3A8A] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A8A] rounded"
        >
          Folio
        </button>

        {/* Zone 2: 4-5 concise single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-stone-600"
        >
          {navCategories.map((item) => {
            const isActive = activeCategory === item.value;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => onSelectCategory(item.value)}
                className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer pb-0.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A8A] rounded ${
                  isActive
                    ? 'text-stone-900 underline underline-offset-8 decoration-[#1E3A8A] decoration-2'
                    : 'hover:text-stone-900 hover:underline underline-offset-8 decoration-stone-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}

          {user ? (
            <button
              type="button"
              onClick={onFilterMyPosts}
              className="whitespace-nowrap shrink-0 text-stone-700 hover:text-stone-900 hover:underline underline-offset-8 decoration-stone-300 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A8A] rounded"
            >
              My Essays
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="whitespace-nowrap shrink-0 hover:text-stone-900 hover:underline underline-offset-8 decoration-stone-300 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A8A] rounded"
            >
              Sign in
            </button>
          )}
        </nav>

        {/* Zone 3: 1 primary CTA action */}
        <div className="flex items-center gap-4 shrink-0">
          {user && (
            <button
              type="button"
              onClick={onSignOut}
              className="text-xs font-medium text-stone-500 hover:text-stone-900 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A8A] rounded"
              title={`Signed in as @${user.username}`}
            >
              Sign out
            </button>
          )}
          <button
            type="button"
            onClick={onOpenEditor}
            className="px-4 py-2 text-sm font-medium text-white bg-[#1E3A8A] hover:bg-[#172554] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
          >
            Write Post
          </button>
        </div>
      </div>
    </header>
  );
}
