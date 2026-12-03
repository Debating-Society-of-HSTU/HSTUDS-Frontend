import { getCachedLeadershipMembers } from '@/lib/data';
import { AlumniClient } from './alumni-client';

export const revalidate = 86400;

export default async function AlumniPage() {
  const members = await getCachedLeadershipMembers('alumni');
  return <AlumniClient members={members} />;
}
