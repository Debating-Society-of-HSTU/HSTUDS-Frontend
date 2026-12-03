import { collection, doc, getDoc, getDocs, query, orderBy, where } from 'firebase/firestore';
import { db } from './firebase';
import {
  BLOG_COLLECTIONS,
  BlogPost,
  DEFAULT_FOOTER_INFO,
  EventItem,
  FOOTER_COLLECTIONS,
  FOOTER_DOC_IDS,
  FooterInfo,
  MembershipRecord,
  Partner,
  extractTextContent,
  normalizeBlog,
  normalizeEvent,
  normalizeFooterData,
  normalizePartnerData,
} from './content-types';

export * from './content-types';

export interface DbQueryOptions {
  strict?: boolean;
}

export async function getAllBlogs(options?: DbQueryOptions): Promise<BlogPost[]> {
  if (!db) return [];
  const allPostsMap = new Map<string, BlogPost>();
  let succeededCount = 0;
  let lastError: unknown = null;

  for (const colName of BLOG_COLLECTIONS) {
    try {
      const snap = await getDocs(collection(db, colName));
      succeededCount += 1;

      if (snap && !snap.empty) {
        snap.docs.forEach((d) => {
          const raw = d.data();
          const normalized = normalizeBlog(d.id, raw);

          // Show published posts or posts without explicit draft/archived status
          const isDraft = normalized.status === 'draft' || normalized.status === 'archived' || raw.isPublished === false;
          if (!isDraft) {
            allPostsMap.set(d.id, normalized);
          }
        });
      }
    } catch (e) {
      lastError = e;
      console.warn(`Querying collection ${colName} failed:`, e);
    }
  }

  if (options?.strict && succeededCount === 0 && lastError) {
    throw lastError;
  }

  const posts = Array.from(allPostsMap.values());
  // Sort descending by date, with order as tie-breaker
  posts.sort((a, b) => {
    const timeA = a.createdAt ? new Date(a.createdAt).getTime() : (a.publishedAt ? new Date(a.publishedAt).getTime() : 0);
    const timeB = b.createdAt ? new Date(b.createdAt).getTime() : (b.publishedAt ? new Date(b.publishedAt).getTime() : 0);
    if (timeB !== timeA) return timeB - timeA;
    return (a.order || 0) - (b.order || 0);
  });

  return posts;
}

export async function getLatestBlogs(count = 3, options?: DbQueryOptions): Promise<BlogPost[]> {
  const all = await getAllBlogs(options);
  return all.slice(0, count);
}

export async function getBlogById(idOrSlug: string, options?: DbQueryOptions): Promise<BlogPost | null> {
  if (!db || !idOrSlug) return null;
  const cleanKey = decodeURIComponent(idOrSlug).trim();
  let lastError: unknown = null;

  for (const colName of BLOG_COLLECTIONS) {
    try {
      // 1. Direct document lookup by doc ID
      try {
        const docRef = doc(db, colName, cleanKey);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          return normalizeBlog(docSnap.id, docSnap.data());
        }
      } catch (innerErr) {
        lastError = innerErr;
        // Continue to query search
      }

      // 2. Query by slug
      const bySlugQuery = query(collection(db, colName), where('slug', '==', cleanKey));
      const slugSnap = await getDocs(bySlugQuery);
      if (!slugSnap.empty) {
        const d = slugSnap.docs[0];
        return normalizeBlog(d.id, d.data());
      }

      // 3. Query by id field
      const byIdQuery = query(collection(db, colName), where('id', '==', cleanKey));
      const idSnap = await getDocs(byIdQuery);
      if (!idSnap.empty) {
        const d = idSnap.docs[0];
        return normalizeBlog(d.id, d.data());
      }
    } catch (e) {
      lastError = e;
      console.warn(`Error finding blog in ${colName}:`, e);
    }
  }

  // Fallback: search all in memory in case of slug/id variations
  const all = await getAllBlogs(options);
  const found = all.find((p) =>
    p.id === cleanKey ||
    p.slug === cleanKey ||
    p.slug?.toLowerCase() === cleanKey.toLowerCase() ||
    p.id.toLowerCase() === cleanKey.toLowerCase()
  );
  if (found) {
    return found;
  }
  if (options?.strict && lastError !== null) {
    throw lastError;
  }
  return null;
}

export async function getUpcomingEvents(count = 20, options?: DbQueryOptions): Promise<EventItem[]> {
  if (!db) return [];
  const today = new Date().toISOString().split('T')[0];
  const collectionsToTry = ['event_logs', 'events', 'upcoming_events'];
  const eventMap = new Map<string, EventItem>();
  let succeededCount = 0;
  let lastError: unknown = null;

  for (const colName of collectionsToTry) {
    try {
      const snap = await getDocs(collection(db, colName));
      succeededCount += 1;
      if (snap && !snap.empty) {
        snap.docs.forEach((docSnap) => {
          const item = normalizeEvent(docSnap.id, docSnap.data());
          if (item.status !== 'draft' && item.status !== 'archived') {
            if (item.eventDate >= today || !item.eventDate) {
              eventMap.set(docSnap.id, item);
            }
          }
        });
      }
    } catch (e) {
      lastError = e;
      console.warn(`Querying upcoming events from ${colName} failed:`, e);
    }
  }

  if (options?.strict && succeededCount === 0 && lastError) {
    throw lastError;
  }

  const events = Array.from(eventMap.values());
  // Sort ascending by event date (soonest first)
  events.sort((a, b) => {
    return (a.eventDate || '').localeCompare(b.eventDate || '');
  });

  return events.slice(0, count);
}

export async function getArchivedEvents(count = 50, options?: DbQueryOptions): Promise<EventItem[]> {
  if (!db) return [];
  const today = new Date().toISOString().split('T')[0];
  const collectionsToTry = ['event_logs', 'events', 'events_archive', 'archived_events'];
  const eventMap = new Map<string, EventItem>();
  let succeededCount = 0;
  let lastError: unknown = null;

  for (const colName of collectionsToTry) {
    try {
      const snap = await getDocs(collection(db, colName));
      succeededCount += 1;
      if (snap && !snap.empty) {
        snap.docs.forEach((docSnap) => {
          const item = normalizeEvent(docSnap.id, docSnap.data());
          if (item.status !== 'draft') {
            // If date is before today, or marked as completed/archived
            if ((item.eventDate && item.eventDate < today) || item.status === 'archived' || item.status === 'past') {
              eventMap.set(docSnap.id, item);
            }
          }
        });
      }
    } catch (e) {
      lastError = e;
      console.warn(`Querying archived events from ${colName} failed:`, e);
    }
  }

  if (options?.strict && succeededCount === 0 && lastError) {
    throw lastError;
  }

  const events = Array.from(eventMap.values());
  // Sort descending by event date (most recent past event first)
  events.sort((a, b) => {
    return (b.eventDate || '').localeCompare(a.eventDate || '');
  });

  return events.slice(0, count);
}

export async function getAllLeadershipMembers(category?: string) {
  if (!db) return [];
  if (category) {
    const snap = await getDocs(query(collection(db, "leadership_members"), orderBy("createdAt", "desc")));
    const docs = snap.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() as any }));
    return docs.filter(d => d.type && d.type.toLowerCase() === category.toLowerCase());
  } else {
    const q = query(collection(db, "leadership_members"), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    return snap.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() }));
  }
}

export async function getNotices() {
  if (!db) return [];
  const q = query(collection(db, "notices"), orderBy("createdAt", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() }));
}

export async function getMagazines() {
  if (!db) return [];
  const q = query(collection(db, "magazines"), orderBy("createdAt", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() }));
}

export async function getResources() {
  if (!db) return [];
  const q = query(collection(db, "resources"), orderBy("createdAt", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() }));
}

export async function getPartners(options?: DbQueryOptions): Promise<Partner[]> {
  if (!db) return [];
  const collectionsToTry = ['partners', 'partner', 'sponsors', 'collaborators'];
  const partnersMap = new Map<string, Partner>();
  let succeededCount = 0;
  let lastError: unknown = null;

  for (const colName of collectionsToTry) {
    try {
      let snap;
      try {
        snap = await getDocs(query(collection(db, colName), orderBy('order', 'asc')));
      } catch {
        try {
          snap = await getDocs(query(collection(db, colName), orderBy('createdAt', 'desc')));
        } catch {
          snap = await getDocs(collection(db, colName));
        }
      }
      succeededCount += 1;

      if (snap && !snap.empty) {
        snap.docs.forEach((docSnap) => {
          const raw = docSnap.data();
          const normalized = normalizePartnerData(docSnap.id, raw);
          if (
            normalized.displayInFrontend &&
            normalized.status !== 'draft' &&
            normalized.status !== 'archived' &&
            normalized.status !== 'hidden'
          ) {
            partnersMap.set(docSnap.id, normalized);
          }
        });
      }
    } catch (err) {
      lastError = err;
      console.warn(`Error querying partners from collection "${colName}":`, err);
    }
  }

  if (options?.strict && succeededCount === 0 && lastError) {
    throw lastError;
  }

  const list = Array.from(partnersMap.values());
  list.sort((a, b) => {
    if (a.order !== b.order) return (a.order ?? 999) - (b.order ?? 999);
    if (a.position !== b.position) return (a.position ?? 999) - (b.position ?? 999);
    return (b.createdAt ?? 0) - (a.createdAt ?? 0);
  });

  return list;
}

export async function getFaqs(options?: DbQueryOptions) {
  if (!db) return [];
  const collectionsToTry = ['faqs', 'faq', 'frequently_asked_questions', 'site_faqs', 'questions'];
  const faqMap = new Map<string, any>();
  let succeededCount = 0;
  let lastError: unknown = null;

  for (const colName of collectionsToTry) {
    try {
      let snap;
      try {
        snap = await getDocs(query(collection(db, colName), orderBy('createdAt', 'desc')));
      } catch {
        snap = await getDocs(collection(db, colName));
      }
      succeededCount += 1;

      if (snap && !snap.empty) {
        snap.docs.forEach((docSnap) => {
          const raw = docSnap.data() as any;
          if (raw.status !== 'draft' && raw.status !== 'archived') {
            const title = raw.question || raw.title || raw.heading || raw.q || 'Frequently Asked Question';
            const rawAnswer = raw.answer || raw.description || raw.bodyRichText || raw.content || raw.ans || raw.a || '';
            const answer = extractTextContent(rawAnswer);
            faqMap.set(docSnap.id, {
              id: docSnap.id,
              ...raw,
              title,
              question: title,
              description: answer,
              answer: answer,
              category: raw.category || 'General',
              order: typeof raw.order === 'number' ? raw.order : 0,
            });
          }
        });
      }
    } catch (e) {
      lastError = e;
      console.warn(`Querying FAQ collection ${colName} failed:`, e);
    }
  }

  if (options?.strict && succeededCount === 0 && lastError) {
    throw lastError;
  }

  const list = Array.from(faqMap.values());
  list.sort((a, b) => {
    if (a.order !== undefined && b.order !== undefined && a.order !== b.order) {
      return a.order - b.order;
    }
    const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return timeB - timeA;
  });

  return list;
}

export async function getGalleries(options?: DbQueryOptions) {
  if (!db) return [];
  const collectionsToTry = ['gallery_items', 'gallery', 'galleries', 'photos', 'site_gallery'];
  const map = new Map<string, any>();
  let succeededCount = 0;
  let lastError: unknown = null;

  for (const colName of collectionsToTry) {
    try {
      let snap;
      try {
        snap = await getDocs(query(collection(db, colName), orderBy('createdAt', 'desc')));
      } catch {
        snap = await getDocs(collection(db, colName));
      }
      succeededCount += 1;

      if (snap && !snap.empty) {
        snap.docs.forEach((docSnap) => {
          map.set(docSnap.id, { id: docSnap.id, ...docSnap.data() });
        });
      }
    } catch (e) {
      lastError = e;
      console.warn(`Querying gallery collection ${colName} failed:`, e);
    }
  }

  if (options?.strict && succeededCount === 0 && lastError) {
    throw lastError;
  }

  return Array.from(map.values());
}

export async function getMembership(queryStr: string): Promise<MembershipRecord | null> {
  if (!db || !queryStr) return null;
  const cleanQuery = queryStr.trim();

  const collectionsToTry = ["memberships", "members", "leadership_members"];

  for (const colName of collectionsToTry) {
    try {
      // 1. By membershipId
      let q = query(collection(db, colName), where("membershipId", "==", cleanQuery));
      let snap = await getDocs(q);

      // 2. By studentId
      if (snap.empty) {
        q = query(collection(db, colName), where("studentId", "==", cleanQuery));
        snap = await getDocs(q);
      }

      // 3. By email / emailAddress
      if (snap.empty) {
        q = query(collection(db, colName), where("email", "==", cleanQuery));
        snap = await getDocs(q);
      }
      if (snap.empty) {
        q = query(collection(db, colName), where("emailAddress", "==", cleanQuery));
        snap = await getDocs(q);
      }

      // 4. By document ID
      if (snap.empty) {
        q = query(collection(db, colName), where("__name__", "==", cleanQuery));
        snap = await getDocs(q);
      }

      if (!snap.empty) {
        const raw = snap.docs[0].data() as any;
        const fullName = raw.fullName || raw.name || raw.memberName || 'Society Member';
        const photoUrl = raw.photoUrl || raw.photo || raw.imageUrl || raw.avatar || `https://picsum.photos/seed/${encodeURIComponent(cleanQuery)}/400/400`;
        const batch = raw.batch !== undefined && raw.batch !== null ? raw.batch : (raw.batchNo || '');
        const department = raw.department || raw.dept || 'Debating Society of HSTU';
        const facebookUrl = raw.facebookUrl || raw.facebook || '';
        const linkedinUrl = raw.linkedinUrl || raw.linkedin || '';
        const email = raw.emailAddress || raw.email || '';
        const phone = raw.phone || raw.contact || raw.contactNo || '';
        const membershipId = raw.membershipId || raw.id || snap.docs[0].id;
        const status = raw.status || 'Active';
        const bloodGroup = raw.bloodGroup || raw.blood || '';
        const issueDate = raw.issueDate || raw.joinedDate || (raw.createdAt ? new Date(raw.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : 'Active Member');

        return {
          id: snap.docs[0].id,
          ...raw,
          membershipId,
          fullName,
          name: fullName,
          batch,
          department,
          photoUrl,
          facebookUrl,
          linkedinUrl,
          email,
          phone,
          status,
          bloodGroup,
          issueDate,
        };
      }
    } catch (err) {
      console.error(`Error querying ${colName} for membership:`, err);
    }
  }
  return null;
}

export async function getCertificate(certificateId: string) {
  if (!db) return null;
  const q = query(collection(db, "certificates"), where("certificateId", "==", certificateId));
  const snap = await getDocs(q);
  if (snap.empty) return null;
  return { id: snap.docs[0].id, ...snap.docs[0].data() };
}

export async function getStaticPage(
  docIds: string | string[],
  collections: string[] = ["pages_static", "site_settings", "static_pages", "pages"],
  options?: DbQueryOptions
) {
  if (!db) return null;
  const ids = Array.isArray(docIds) ? docIds : [docIds];
  let succeededCount = 0;
  let lastError: unknown = null;

  for (const colName of collections) {
    for (const docId of ids) {
      try {
        const docRef = doc(db, colName, docId);
        const docSnap = await getDoc(docRef);
        succeededCount += 1;
        if (docSnap.exists()) {
          const data = docSnap.data();
          const markdownContent = data.contentMarkdown || data.content || data.bodyRichText || data.markdown || data.description || data.text || '';
          if (markdownContent || Object.keys(data).length > 0) {
            return {
              id: docSnap.id,
              contentMarkdown: markdownContent,
              updatedAt: data.updatedAt,
              ...data
            };
          }
        }
      } catch (err) {
        lastError = err;
        console.warn(`Could not fetch static doc ${docId} from ${colName}:`, err);
      }
    }
  }

  if (options?.strict && succeededCount === 0 && lastError) {
    throw lastError;
  }

  return null;
}

export async function getConstitution(options?: DbQueryOptions) {
  return getStaticPage(["constitution", "constitution_page", "rules"], undefined, options);
}

export async function getHistory(options?: DbQueryOptions) {
  return getStaticPage(["history", "our_history", "history_page"], undefined, options);
}

export async function getTermsOfService(options?: DbQueryOptions) {
  return getStaticPage(["terms_of_service", "terms", "tos", "termsofservice", "terms-of-service"], undefined, options);
}

export async function getPrivacyPolicy(options?: DbQueryOptions) {
  return getStaticPage(["privacy_policy", "privacy", "privacypolicy", "privacy-policy", "policy"], undefined, options);
}

export async function getLocation(options?: DbQueryOptions) {
  if (!db) return null;
  try {
    const qLocation = query(collection(db, "site_settings"), where("__name__", "==", "location"));
    const snapLocation = await getDocs(qLocation);
    const locationData = snapLocation.empty ? null : snapLocation.docs[0].data();

    const footer = await getFooterInfo(options);

    return {
      id: "location",
      mapIframe: locationData?.mapIframe,
      address: footer?.address || locationData?.address,
      ...locationData
    };
  } catch (e) {
    console.error("Failed to fetch location", e);
    if (options?.strict) {
      throw e;
    }
    return null;
  }
}

export async function getFooterInfo(options?: DbQueryOptions): Promise<FooterInfo> {
  if (!db) return DEFAULT_FOOTER_INFO;
  let succeededCount = 0;
  let lastError: unknown = null;

  // 1. Primary check: direct document site_settings / footer
  try {
    const docRef = doc(db, 'site_settings', 'footer');
    const docSnap = await getDoc(docRef);
    succeededCount += 1;
    if (docSnap.exists()) {
      const data = docSnap.data();
      const normalized = normalizeFooterData(data);
      return { ...DEFAULT_FOOTER_INFO, ...normalized };
    }
  } catch (e) {
    lastError = e;
    console.warn('Error querying site_settings/footer directly:', e);
  }

  // 2. Fallback check on other collections if site_settings/footer was not found
  const mergedData: any = { ...DEFAULT_FOOTER_INFO };

  for (const colName of FOOTER_COLLECTIONS) {
    for (const docId of FOOTER_DOC_IDS) {
      try {
        const docRef = doc(db, colName, docId);
        const docSnap = await getDoc(docRef);
        succeededCount += 1;
        if (docSnap.exists()) {
          const data = docSnap.data();
          const normalized = normalizeFooterData(data);
          for (const [k, v] of Object.entries(normalized)) {
            if (v !== undefined && v !== '') {
              mergedData[k] = v;
            }
          }
        }
      } catch (e) {
        lastError = e;
        // Continue silently
      }
    }
  }

  if (options?.strict && succeededCount === 0 && lastError) {
    throw lastError;
  }

  return mergedData;
}
