import { NextResponse } from 'next/server';
import {
  getCachedArchivedEvents,
  getCachedBlogs,
  getCachedFaqs,
  getCachedLeadershipMembers,
  getCachedMagazines,
  getCachedNotices,
  getCachedResources,
  getCachedUpcomingEvents,
} from '@/lib/data';
import { SearchItem } from '@/lib/content-types';

export const revalidate = 86400;

export async function GET() {
  const [
    blogs,
    members,
    notices,
    magazines,
    resources,
    faqs,
    upcomingEvents,
    archivedEvents,
  ] = await Promise.all([
    getCachedBlogs(),
    getCachedLeadershipMembers(),
    getCachedNotices(),
    getCachedMagazines(),
    getCachedResources(),
    getCachedFaqs(),
    getCachedUpcomingEvents(100),
    getCachedArchivedEvents(100),
  ]);

  const items: SearchItem[] = [
    ...blogs.map((b: any) => ({
      id: b.id,
      title: String(b.title || 'Untitled Blog'),
      description: String(b.description || b.content || ''),
      category: 'Blog',
      link: `/blog/${b.id}`,
    })),
    ...members.map((m: any) => ({
      id: m.id,
      title: String(m.name || 'Unknown Member'),
      description: String(m.designation || m.bio || ''),
      category: 'Leadership',
      link: `/leadership`,
    })),
    ...notices.map((n: any) => ({
      id: n.id,
      title: String(n.title || 'Untitled Notice'),
      description: String(n.description || ''),
      category: 'Notice',
      link: `/notices`,
    })),
    ...magazines.map((m: any) => ({
      id: m.id,
      title: String(m.title || 'Untitled Magazine'),
      description: String(m.description || ''),
      category: 'Magazine',
      link: `/magazine`,
    })),
    ...resources.map((r: any) => ({
      id: r.id,
      title: String(r.title || 'Untitled Resource'),
      description: String(r.description || ''),
      category: 'Resource',
      link: `/resources`,
    })),
    ...faqs.map((f: any) => ({
      id: f.id,
      title: String(f.question || f.title || 'FAQ'),
      description: String(f.answer || f.description || ''),
      category: 'FAQ',
      link: `/`,
    })),
    ...upcomingEvents.map((e: any) => ({
      id: e.id,
      title: String(e.title || e.name || 'Upcoming Event'),
      description: String(e.description || ''),
      category: 'Event',
      link: `/events`,
    })),
    ...archivedEvents.map((e: any) => ({
      id: e.id,
      title: String(e.title || e.name || 'Archived Event'),
      description: String(e.description || ''),
      category: 'Event',
      link: `/events`,
    })),
  ];

  return NextResponse.json(items, {
    headers: {
      'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=3600',
    },
  });
}
