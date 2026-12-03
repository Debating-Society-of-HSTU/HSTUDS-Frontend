import { getCachedUpcomingEvents } from '@/lib/data';
import { UpcomingClient } from './upcoming-client';

export const revalidate = 86400;

export default async function UpcomingPage() {
  const events = await getCachedUpcomingEvents(20);
  return <UpcomingClient events={events} />;
}
