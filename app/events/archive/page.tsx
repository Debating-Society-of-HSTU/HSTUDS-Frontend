import { getCachedArchivedEvents } from '@/lib/data';
import { ArchiveClient } from './archive-client';

export const revalidate = 86400;

export default async function ArchivePage() {
  const events = await getCachedArchivedEvents(50);
  return <ArchiveClient events={events} />;
}
