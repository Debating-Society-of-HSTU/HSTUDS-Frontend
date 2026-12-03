import { generateStaticParams as generateContentBlogStaticParams } from '../../content/blog/[id]/page';

export const revalidate = 86400;
export const dynamicParams = true;

export async function generateStaticParams(): Promise<{ id: string }[]> {
  return generateContentBlogStaticParams();
}

export { default } from '../../content/blog/[id]/page';
