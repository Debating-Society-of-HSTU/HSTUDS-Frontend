import { getCachedResources } from '@/lib/data';
import { ResourcesClient } from './resources-client';

export const revalidate = 86400;

export default async function ResourcesPage() {
  const resources = await getCachedResources();
  return <ResourcesClient resources={resources} />;
}
