import { getCachedBlogs } from '@/lib/data';
import { BlogListClient } from './blog-list-client';

export const revalidate = 86400;

export default async function BlogPage() {
  const blogs = await getCachedBlogs();
  return <BlogListClient blogs={blogs} />;
}
