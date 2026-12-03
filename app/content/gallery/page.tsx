import { getCachedGalleries } from '@/lib/data';
import { GalleryClient } from './gallery-client';

export const revalidate = 86400;

export default async function GalleryPage() {
  const galleries = await getCachedGalleries();
  return <GalleryClient galleries={galleries} />;
}
