import { Comment, Post, User } from './types';

class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(path, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(data.error || 'Request failed. Please try again.', response.status);
  }
  return data as T;
}

export const api = {
  register(payload: {
    name: string;
    username: string;
    email: string;
    password: string;
    bio?: string;
  }) {
    return request<{ token: string; user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  login(payload: { identifier: string; password: string }) {
    return request<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getMe(token: string) {
    return request<{ user: User }>('/api/auth/me', {}, token);
  },

  listPosts(params?: { category?: string; q?: string; author?: string }) {
    const search = new URLSearchParams();
    if (params?.category && params.category !== 'All') {
      search.set('category', params.category);
    }
    if (params?.q?.trim()) {
      search.set('q', params.q.trim());
    }
    if (params?.author?.trim()) {
      search.set('author', params.author.trim());
    }
    const qs = search.toString();
    return request<{ posts: Post[] }>(`/api/posts${qs ? `?${qs}` : ''}`);
  },

  getPost(id: number) {
    return request<{ post: Post; comments: Comment[] }>(`/api/posts/${id}`);
  },

  createPost(
    payload: {
      title: string;
      subtitle: string;
      category: string;
      cover_image: string;
      content: string;
    },
    token: string
  ) {
    return request<{ post: Post }>(
      '/api/posts',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      token
    );
  },

  updatePost(
    id: number,
    payload: {
      title: string;
      subtitle: string;
      category: string;
      cover_image: string;
      content: string;
    },
    token: string
  ) {
    return request<{ post: Post }>(
      `/api/posts/${id}`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      },
      token
    );
  },

  deletePost(id: number, token: string) {
    return request<{ deleted: boolean; id: number }>(
      `/api/posts/${id}`,
      {
        method: 'DELETE',
      },
      token
    );
  },

  createComment(postId: number, body: string, token: string) {
    return request<{ comment: Comment }>(
      `/api/posts/${postId}/comments`,
      {
        method: 'POST',
        body: JSON.stringify({ body }),
      },
      token
    );
  },

  deleteComment(commentId: number, token: string) {
    return request<{ deleted: boolean; id: number }>(
      `/api/comments/${commentId}`,
      {
        method: 'DELETE',
      },
      token
    );
  },
};
