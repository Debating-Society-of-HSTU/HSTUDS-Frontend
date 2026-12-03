import { getCachedNotices } from '@/lib/data';
import { NoticeClient } from './notice-client';

export const revalidate = 86400;

export default async function NoticePage() {
  const notices = await getCachedNotices();
  return <NoticeClient notices={notices} />;
}
