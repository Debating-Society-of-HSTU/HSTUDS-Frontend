import { getCachedMagazines } from '@/lib/data';
import { MagazineClient } from './magazine-client';

export const revalidate = 86400;

export default async function MagazinePage() {
  const magazines = await getCachedMagazines();
  return <MagazineClient magazines={magazines} />;
}
