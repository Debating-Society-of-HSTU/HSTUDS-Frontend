import { notFound } from 'next/navigation';
import { getCachedBlogById, getCachedBlogs } from '@/lib/data';
import { BlogPostClient } from './blog-post-client';

export const revalidate = 86400;
export const dynamicParams = true;

export async function generateStaticParams(): Promise<{ id: string }[]> {
  const blogs = await getCachedBlogs();
  const keys = new Set<string>();

  for (const post of blogs) {
    if (post.id) keys.add(post.id);
    if (post.slug) keys.add(post.slug);
  }

  return Array.from(keys).map((id) => ({ id }));
}

export default async function BlogPostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const post = await getCachedBlogById(id);

  if (!post) {
    notFound();
  }

  return <BlogPostClient post={post} />;
}
