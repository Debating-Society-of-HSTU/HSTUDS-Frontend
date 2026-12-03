import { getCachedLocation } from '@/lib/data';
import { LocationClient } from './location-client';

export const revalidate = 86400;

export default async function LocationPage() {
  const content = await getCachedLocation();
  return <LocationClient content={content} />;
}
