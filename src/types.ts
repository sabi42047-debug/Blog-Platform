export interface User {
  id: number;
  name: string;
  username: string;
  email: string;
  bio: string;
  created_at: string;
}

export interface Post {
  id: number;
  author_id: number;
  title: string;
  slug: string;
  subtitle: string;
  category: string;
  cover_image: string;
  content: string;
  read_time: number;
  created_at: string;
  updated_at: string;
  author_name: string;
  author_username: string;
  author_bio: string;
  comment_count: number;
}

export interface Comment {
  id: number;
  post_id: number;
  author_id: number;
  body: string;
  created_at: string;
  author_name: string;
  author_username: string;
}

export type CategoryOption = 'All' | 'Technology' | 'Design' | 'Culture' | 'Craft' | 'Essays';

export const EDITORIAL_GALLERY = [
  {
    label: 'Sunlit Desk',
    url: '/src/assets/images/lead_editorial_studio_1796631580944.jpg',
  },
  {
    label: 'Letterpress Type',
    url: '/src/assets/images/essay_typography_press_1796631581481.jpg',
  },
  {
    label: 'Library Atrium',
    url: '/src/assets/images/essay_modern_architecture_1796631582053.jpg',
  },
  {
    label: 'Stoneware & Linen',
    url: '/src/assets/images/essay_analog_craft_1796631582682.jpg',
  },
] as const;
