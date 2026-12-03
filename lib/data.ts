import { unstable_cache } from 'next/cache';
import {
  getAllBlogs,
  getAllLeadershipMembers,
  getArchivedEvents,
  getBlogById,
  getConstitution,
  getFaqs,
  getFooterInfo,
  getGalleries,
  getHistory,
  getLocation,
  getMagazines,
  getNotices,
  getPartners,
  getPrivacyPolicy,
  getResources,
  getTermsOfService,
  getUpcomingEvents,
} from './db';
import {
  BlogPost,
  DEFAULT_FOOTER_INFO,
  EventItem,
  FooterInfo,
  Partner,
} from './content-types';

export const CACHE_REVALIDATE_SECONDS = 86400;

export const VALID_CACHE_TAGS = [
  'content',
  'blogs',
  'events',
  'leadership',
  'notices',
  'magazines',
  'resources',
  'partners',
  'faqs',
  'galleries',
  'footer',
  'static-pages',
  'location',
] as const;

export type CacheTag = (typeof VALID_CACHE_TAGS)[number];

function toPlainJson<T>(value: T): T {
  if (value === undefined || value === null) return value;
  return JSON.parse(
    JSON.stringify(value, function replacer(this: Record<string, unknown>, key: string, v: unknown) {
      const raw = this?.[key] as { toDate?: () => Date } | undefined;
      if (raw && typeof raw === 'object' && typeof raw.toDate === 'function') {
        try {
          return raw.toDate().toISOString();
        } catch {
          // fall through
        }
      }
      return v;
    })
  );
}

const fetchCachedBlogs = unstable_cache(
  async (): Promise<BlogPost[]> => toPlainJson(await getAllBlogs({ strict: true })),
  ['blogs:all'],
  { revalidate: CACHE_REVALIDATE_SECONDS, tags: ['blogs', 'content'] }
);

export async function getCachedBlogs(): Promise<BlogPost[]> {
  try {
    return await fetchCachedBlogs();
  } catch (err) {
    console.warn('getCachedBlogs fallback:', err);
    return [];
  }
}

export async function getCachedLatestBlogs(count = 3): Promise<BlogPost[]> {
  const all = await getCachedBlogs();
  return all.slice(0, count);
}

const fetchCachedBlogById = unstable_cache(
  async (key: string): Promise<BlogPost | null> => toPlainJson(await getBlogById(key, { strict: true })),
  ['blogs:by-id'],
  { revalidate: CACHE_REVALIDATE_SECONDS, tags: ['blogs', 'content'] }
);

export async function getCachedBlogById(idOrSlug: string): Promise<BlogPost | null> {
  if (!idOrSlug) return null;
  let cleanKey = idOrSlug;
  try {
    cleanKey = decodeURIComponent(idOrSlug);
  } catch {
    // keep raw key if malformed encoding
  }
  cleanKey = cleanKey.trim();
  if (!cleanKey) return null;

  try {
    return await fetchCachedBlogById(cleanKey);
  } catch (err) {
    console.warn(`getCachedBlogById fallback for "${cleanKey}":`, err);
    return null;
  }
}

const fetchCachedUpcomingEvents = unstable_cache(
  async (): Promise<EventItem[]> => toPlainJson(await getUpcomingEvents(Number.MAX_SAFE_INTEGER, { strict: true })),
  ['events:upcoming'],
  { revalidate: CACHE_REVALIDATE_SECONDS, tags: ['events', 'content'] }
);

export async function getCachedUpcomingEvents(count = 20): Promise<EventItem[]> {
  try {
    const all = await fetchCachedUpcomingEvents();
    return all.slice(0, count);
  } catch (err) {
    console.warn('getCachedUpcomingEvents fallback:', err);
    return [];
  }
}

const fetchCachedArchivedEvents = unstable_cache(
  async (): Promise<EventItem[]> => toPlainJson(await getArchivedEvents(Number.MAX_SAFE_INTEGER, { strict: true })),
  ['events:archived'],
  { revalidate: CACHE_REVALIDATE_SECONDS, tags: ['events', 'content'] }
);

export async function getCachedArchivedEvents(count = 50): Promise<EventItem[]> {
  try {
    const all = await fetchCachedArchivedEvents();
    return all.slice(0, count);
  } catch (err) {
    console.warn('getCachedArchivedEvents fallback:', err);
    return [];
  }
}

const fetchCachedLeadershipMembers = unstable_cache(
  async (): Promise<any[]> => toPlainJson(await getAllLeadershipMembers()),
  ['leadership:all'],
  { revalidate: CACHE_REVALIDATE_SECONDS, tags: ['leadership', 'content'] }
);

export async function getCachedLeadershipMembers(category?: string): Promise<any[]> {
  try {
    const docs = await fetchCachedLeadershipMembers();
    if (category) {
      return docs.filter((d) => d.type && d.type.toLowerCase() === category.toLowerCase());
    }
    return docs;
  } catch (err) {
    console.warn('getCachedLeadershipMembers fallback:', err);
    return [];
  }
}

const fetchCachedNotices = unstable_cache(
  async (): Promise<any[]> => toPlainJson(await getNotices()),
  ['notices:all'],
  { revalidate: CACHE_REVALIDATE_SECONDS, tags: ['notices', 'content'] }
);

export async function getCachedNotices(): Promise<any[]> {
  try {
    return await fetchCachedNotices();
  } catch (err) {
    console.warn('getCachedNotices fallback:', err);
    return [];
  }
}

const fetchCachedMagazines = unstable_cache(
  async (): Promise<any[]> => toPlainJson(await getMagazines()),
  ['magazines:all'],
  { revalidate: CACHE_REVALIDATE_SECONDS, tags: ['magazines', 'content'] }
);

export async function getCachedMagazines(): Promise<any[]> {
  try {
    return await fetchCachedMagazines();
  } catch (err) {
    console.warn('getCachedMagazines fallback:', err);
    return [];
  }
}

const fetchCachedResources = unstable_cache(
  async (): Promise<any[]> => toPlainJson(await getResources()),
  ['resources:all'],
  { revalidate: CACHE_REVALIDATE_SECONDS, tags: ['resources', 'content'] }
);

export async function getCachedResources(): Promise<any[]> {
  try {
    return await fetchCachedResources();
  } catch (err) {
    console.warn('getCachedResources fallback:', err);
    return [];
  }
}

const fetchCachedPartners = unstable_cache(
  async (): Promise<Partner[]> => toPlainJson(await getPartners({ strict: true })),
  ['partners:all'],
  { revalidate: CACHE_REVALIDATE_SECONDS, tags: ['partners', 'content'] }
);

export async function getCachedPartners(): Promise<Partner[]> {
  try {
    return await fetchCachedPartners();
  } catch (err) {
    console.warn('getCachedPartners fallback:', err);
    return [];
  }
}

const fetchCachedFaqs = unstable_cache(
  async (): Promise<any[]> => toPlainJson(await getFaqs({ strict: true })),
  ['faqs:all'],
  { revalidate: CACHE_REVALIDATE_SECONDS, tags: ['faqs', 'content'] }
);

export async function getCachedFaqs(): Promise<any[]> {
  try {
    return await fetchCachedFaqs();
  } catch (err) {
    console.warn('getCachedFaqs fallback:', err);
    return [];
  }
}

const fetchCachedGalleries = unstable_cache(
  async (): Promise<any[]> => toPlainJson(await getGalleries({ strict: true })),
  ['galleries:all'],
  { revalidate: CACHE_REVALIDATE_SECONDS, tags: ['galleries', 'content'] }
);

export async function getCachedGalleries(): Promise<any[]> {
  try {
    return await fetchCachedGalleries();
  } catch (err) {
    console.warn('getCachedGalleries fallback:', err);
    return [];
  }
}

const fetchCachedFooterInfo = unstable_cache(
  async (): Promise<FooterInfo> => toPlainJson(await getFooterInfo({ strict: true })),
  ['footer:info'],
  { revalidate: CACHE_REVALIDATE_SECONDS, tags: ['footer', 'content'] }
);

export async function getCachedFooterInfo(): Promise<FooterInfo> {
  try {
    return await fetchCachedFooterInfo();
  } catch (err) {
    console.warn('getCachedFooterInfo fallback:', err);
    return DEFAULT_FOOTER_INFO;
  }
}

const fetchCachedConstitution = unstable_cache(
  async (): Promise<any | null> => toPlainJson(await getConstitution({ strict: true })),
  ['static-pages:constitution'],
  { revalidate: CACHE_REVALIDATE_SECONDS, tags: ['static-pages', 'content'] }
);

export async function getCachedConstitution(): Promise<any | null> {
  try {
    return await fetchCachedConstitution();
  } catch (err) {
    console.warn('getCachedConstitution fallback:', err);
    return null;
  }
}

const fetchCachedHistory = unstable_cache(
  async (): Promise<any | null> => toPlainJson(await getHistory({ strict: true })),
  ['static-pages:history'],
  { revalidate: CACHE_REVALIDATE_SECONDS, tags: ['static-pages', 'content'] }
);

export async function getCachedHistory(): Promise<any | null> {
  try {
    return await fetchCachedHistory();
  } catch (err) {
    console.warn('getCachedHistory fallback:', err);
    return null;
  }
}

const fetchCachedPrivacyPolicy = unstable_cache(
  async (): Promise<any | null> => toPlainJson(await getPrivacyPolicy({ strict: true })),
  ['static-pages:privacy-policy'],
  { revalidate: CACHE_REVALIDATE_SECONDS, tags: ['static-pages', 'content'] }
);

export async function getCachedPrivacyPolicy(): Promise<any | null> {
  try {
    return await fetchCachedPrivacyPolicy();
  } catch (err) {
    console.warn('getCachedPrivacyPolicy fallback:', err);
    return null;
  }
}

const fetchCachedTermsOfService = unstable_cache(
  async (): Promise<any | null> => toPlainJson(await getTermsOfService({ strict: true })),
  ['static-pages:terms-of-service'],
  { revalidate: CACHE_REVALIDATE_SECONDS, tags: ['static-pages', 'content'] }
);

export async function getCachedTermsOfService(): Promise<any | null> {
  try {
    return await fetchCachedTermsOfService();
  } catch (err) {
    console.warn('getCachedTermsOfService fallback:', err);
    return null;
  }
}

const fetchCachedLocation = unstable_cache(
  async (): Promise<any | null> => toPlainJson(await getLocation({ strict: true })),
  ['location:info'],
  { revalidate: CACHE_REVALIDATE_SECONDS, tags: ['location', 'footer', 'content'] }
);

export async function getCachedLocation(): Promise<any | null> {
  try {
    return await fetchCachedLocation();
  } catch (err) {
    console.warn('getCachedLocation fallback:', err);
    return null;
  }
}
