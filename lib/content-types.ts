export interface BlogPost {
  id: string;
  slug?: string;
  title: string;
  coverImageUrl?: string;
  imageUrl?: string;
  contentMarkdown?: string;
  bodyRichText?: string;
  content?: string;
  description?: string;
  excerpt?: string;
  summary?: string;
  readTimeMinutes?: number;
  tags?: string[];
  category?: string;
  author?: string;
  authorName?: string;
  authorImageUrl?: string;
  authorAvatar?: string;
  authorRole?: string;
  createdAt?: any;
  publishedAt?: any;
  status?: string;
  featured?: boolean;
  order?: number;
  [key: string]: any;
}

export interface Partner {
  id: string;
  name: string;
  category?: string;
  description?: string;
  displayInFrontend?: boolean;
  image?: string;
  imageUrl?: string;
  logo?: string;
  logoUrl?: string;
  order?: number;
  position?: number;
  status?: string;
  websiteUrl?: string;
  createdAt?: any;
  [key: string]: any;
}

export interface EventItem {
  id: string;
  title: string;
  descriptionMarkdown: string;
  description?: string;
  contentMarkdown?: string;
  bodyRichText?: string;
  location: string;
  coverImageUrl: string;
  imageUrl?: string;
  eventDate: string;
  time?: string;
  googleFormUrl?: string;
  registrationUrl?: string;
  facebookUrl?: string;
  status?: string;
  [key: string]: any;
}

export interface MembershipRecord {
  id: string;
  membershipId: string;
  fullName: string;
  name: string;
  batch: string | number;
  department: string;
  photoUrl: string;
  facebookUrl?: string;
  linkedinUrl?: string;
  email?: string;
  phone?: string;
  bloodGroup?: string;
  status?: string;
  role?: string;
  designation?: string;
  issueDate?: string;
  validUntil?: string;
  session?: string;
  studentId?: string;
  description?: string;
  [key: string]: any;
}

export interface FooterInfo {
  address?: string;
  email?: string;
  facebookUrl?: string;
  instagramUrl?: string;
  linkedinUrl?: string;
  phone?: string;
  youtubeUrl?: string;
  updatedAt?: number;
  twitterUrl?: string;
  githubUrl?: string;
  siteName?: string;
  tagline?: string;
  description?: string;
  location?: string;
  newsletterUrl?: string;
  newsletterLabel?: string;
  copyrightText?: string;
  quickLinks?: { label: string; href: string }[];
  resourceLinks?: { label: string; href: string }[];
  [key: string]: any;
}

export interface SearchItem {
  id: string;
  title: string;
  description: string;
  category: string;
  link: string;
}

export const BLOG_COLLECTIONS = ['blog', 'blogs', 'posts', 'articles', 'content_blog', 'blog_posts', 'site_blogs'];

export const DEFAULT_FOOTER_INFO: FooterInfo = {
  address: "TSC, HSTU, Dinajpur 5200",
  email: "hstu.rs@gmail.com",
  facebookUrl: "https://www.facebook.com/hsturesearchsociety",
  instagramUrl: "https://www.instagram.com/iaasbd_hstu/",
  linkedinUrl: "https://linkedin.com/company/hstu-research-society",
  phone: "+880 1730-826594",
  youtubeUrl: "https://www.youtube.com/@hsturesearchsociety3168",
  siteName: "Debating Society of HSTU",
  description: "Fostering Talent and cultivating logical thinking within youths.",
  newsletterUrl: "https://forms.gle/3NG63JDYm9Qmgg379",
  newsletterLabel: "Join our Newsletter",
};

export const FOOTER_COLLECTIONS = ['site_settings', 'settings', 'footer', 'pages_static', 'static_pages'];
export const FOOTER_DOC_IDS = ['footer', 'general', 'contact', 'socials', 'info', 'main'];

// Helper to extract clean text from rich object or HTML/Markdown
export function extractTextContent(val: any): string {
  if (!val) return '';
  if (typeof val === 'string') return val;
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);

  if (typeof val === 'object') {
    // If it's a Tiptap / ProseMirror Document node
    if (val.type === 'doc' && Array.isArray(val.content)) {
      return renderTiptapNodes(val.content).trim();
    }

    // If it's an array of nodes
    if (Array.isArray(val)) {
      return val.map((item) => extractTextContent(item)).filter(Boolean).join('\n\n');
    }

    // Single node object
    if (val.content) {
      return extractTextContent(val.content);
    }
    if (val.text) {
      return String(val.text);
    }
    if (val.value) {
      return extractTextContent(val.value);
    }
    if (val.html) {
      return String(val.html);
    }
    if (val.markdown) {
      return String(val.markdown);
    }

    try {
      return JSON.stringify(val);
    } catch {
      return '';
    }
  }
  return String(val);
}

function renderTiptapNodes(nodes: any[]): string {
  if (!Array.isArray(nodes)) return '';
  return nodes
    .map((node) => {
      if (!node) return '';
      if (typeof node === 'string') return node;

      const nodeType = node.type || '';
      const contentNodes = Array.isArray(node.content) ? node.content : [];

      // Extract inline text with basic formatting
      const textFromContent = contentNodes
        .map((child: any) => {
          if (!child) return '';
          if (child.type === 'text') {
            let t = child.text || '';
            if (Array.isArray(child.marks)) {
              child.marks.forEach((mark: any) => {
                if (mark.type === 'bold' || mark.type === 'strong') t = `**${t}**`;
                if (mark.type === 'italic' || mark.type === 'em') t = `*${t}*`;
                if (mark.type === 'code') t = `\`${t}\``;
                if (mark.type === 'link' && mark.attrs?.href) t = `[${t}](${mark.attrs.href})`;
              });
            }
            return t;
          }
          if (child.type === 'hardBreak') return '\n';
          return extractTextContent(child);
        })
        .join('');

      switch (nodeType) {
        case 'heading': {
          const level = node.attrs?.level || 2;
          const hashes = '#'.repeat(level);
          return `${hashes} ${textFromContent}`;
        }
        case 'paragraph':
          return textFromContent;
        case 'bulletList':
          return contentNodes
            .map((li: any) => `- ${renderTiptapNodes(li.content || []).trim()}`)
            .join('\n');
        case 'orderedList':
          return contentNodes
            .map((li: any, i: number) => `${i + 1}. ${renderTiptapNodes(li.content || []).trim()}`)
            .join('\n');
        case 'listItem':
          return textFromContent || renderTiptapNodes(contentNodes);
        case 'blockquote':
          return textFromContent
            .split('\n')
            .map((line: string) => `> ${line}`)
            .join('\n');
        case 'codeBlock': {
          const lang = node.attrs?.language || '';
          return `\`\`\`${lang}\n${textFromContent}\n\`\`\``;
        }
        case 'horizontalRule':
          return '---';
        case 'image':
          return `![${node.attrs?.alt || 'image'}](${node.attrs?.src || ''})`;
        default:
          return textFromContent || (node.text ? String(node.text) : '');
      }
    })
    .filter(Boolean)
    .join('\n\n');
}

export function parseFirebaseDate(dateField: any): string | null {
  if (!dateField) return null;
  if (typeof dateField === 'string') return dateField;
  if (dateField instanceof Date) return dateField.toISOString();
  if (typeof dateField?.toDate === 'function') {
    try {
      return dateField.toDate().toISOString();
    } catch {
      // ignore
    }
  }
  if (typeof dateField?.seconds === 'number') {
    return new Date(dateField.seconds * 1000).toISOString();
  }
  if (typeof dateField === 'number') {
    return new Date(dateField).toISOString();
  }
  return null;
}

export function normalizeBlog(docId: string, raw: any): BlogPost {
  const data = raw || {};
  const rawContent = data.bodyRichText || data.contentMarkdown || data.content || data.body || data.description || data.articleBody || data.html || data.text || '';
  const contentText = extractTextContent(rawContent);

  const dateVal = parseFirebaseDate(data.publishedAt)
    || parseFirebaseDate(data.createdAt)
    || parseFirebaseDate(data.date)
    || parseFirebaseDate(data.updatedAt)
    || parseFirebaseDate(data.timestamp);

  const cover = data.coverImageUrl
    || data.coverImage
    || data.imageUrl
    || data.image
    || data.thumbnail
    || data.bannerUrl
    || data.featuredImage
    || '';

  // Extract clean plain text for excerpt
  let plainExcerpt = data.excerpt || data.summary || data.shortDescription || '';
  if (!plainExcerpt && contentText) {
    plainExcerpt = contentText
      .replace(/<[^>]+>/g, ' ')
      .replace(/[*#`_~\[\]]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .substring(0, 180);
    if (contentText.length > 180) plainExcerpt += '...';
  }

  // Tags extraction
  let tagList: string[] = [];
  if (Array.isArray(data.tags)) {
    tagList = data.tags.filter(Boolean).map((t: any) => String(t).trim());
  } else if (typeof data.tags === 'string') {
    tagList = data.tags.split(',').map((t: string) => t.trim()).filter(Boolean);
  } else if (Array.isArray(data.categories)) {
    tagList = data.categories.filter(Boolean).map((c: any) => String(c).trim());
  } else if (typeof data.category === 'string' && data.category.trim()) {
    tagList = [data.category.trim()];
  }

  // Calculate read time if not provided
  const wordCount = contentText ? contentText.split(/\s+/).length : 0;
  const estimatedReadTime = data.readTimeMinutes || data.readTime || data.readingTime || Math.max(1, Math.ceil(wordCount / 200));

  const authorName = data.authorName || data.author || data.writer || data.createdBy || 'CE Club HSTU';
  const authorAvatar = data.authorImageUrl || data.authorAvatar || data.authorImage || data.avatar || data.authorPhoto || '';
  const authorRole = data.authorRole || data.role || data.designation || data.authorDesignation || '';

  return {
    id: docId,
    ...data,
    slug: data.slug || docId,
    title: data.title || data.heading || data.name || 'Untitled Article',
    coverImageUrl: cover,
    imageUrl: cover,
    contentMarkdown: contentText,
    bodyRichText: contentText,
    content: contentText,
    description: contentText,
    excerpt: plainExcerpt,
    summary: plainExcerpt,
    readTimeMinutes: estimatedReadTime,
    tags: tagList,
    category: data.category || (tagList[0] || 'General'),
    author: authorName,
    authorName: authorName,
    authorImageUrl: authorAvatar,
    authorAvatar: authorAvatar,
    authorRole: authorRole,
    createdAt: dateVal,
    publishedAt: dateVal,
    status: data.status || 'published',
    featured: Boolean(data.featured),
    order: typeof data.order === 'number' ? data.order : 0,
  };
}

export function normalizeEvent(docId: string, raw: any): EventItem {
  const data = raw || {};
  const desc = data.descriptionMarkdown || data.description || data.contentMarkdown || data.bodyRichText || data.content || '';
  const cover = data.coverImageUrl || data.imageUrl || data.image || data.coverImage || data.thumbnail || 'https://picsum.photos/seed/event_' + docId + '/800/450';
  const rawDate = data.eventDate || data.date || data.startDate || (typeof data.createdAt?.toDate === 'function' ? data.createdAt.toDate().toISOString().split('T')[0] : '');

  return {
    id: docId,
    ...data,
    title: data.title || 'Untitled Event',
    descriptionMarkdown: desc,
    description: desc,
    location: data.location || data.venue || 'HSTU Campus / TBA',
    coverImageUrl: cover,
    imageUrl: cover,
    eventDate: rawDate || new Date().toISOString().split('T')[0],
    time: data.time || data.eventTime || data.startTime || 'TBA',
    googleFormUrl: data.googleFormUrl || data.registrationUrl || data.formUrl || data.ticketUrl || '',
    facebookUrl: data.facebookUrl || data.galleryUrl || data.link || '',
    status: data.status || 'published',
  };
}

export function normalizePartnerData(id: string, raw: any): Partner {
  const imageUrl = raw.imageUrl || raw.logoUrl || raw.image || raw.logo || '';
  const websiteUrl = raw.websiteUrl || raw.url || raw.link || raw.website || '';
  const name = raw.name || raw.title || raw.companyName || 'Partner';
  const category = raw.category || raw.type || 'Corporate Partner';
  const description = raw.description || raw.desc || raw.about || '';
  const order = typeof raw.order === 'number' ? raw.order : typeof raw.position === 'number' ? raw.position : 999;
  const position = typeof raw.position === 'number' ? raw.position : order;
  const displayInFrontend = raw.displayInFrontend !== false;
  const status = raw.status || 'published';

  return {
    id,
    ...raw,
    name,
    category,
    description,
    displayInFrontend,
    image: imageUrl,
    imageUrl,
    logo: imageUrl,
    logoUrl: imageUrl,
    order,
    position,
    status,
    websiteUrl,
    createdAt: raw.createdAt || Date.now(),
  };
}

export function normalizeFooterData(raw: any): FooterInfo {
  if (!raw || typeof raw !== 'object') return {};

  const address = extractTextContent(
    raw.address || raw.location || raw.officeAddress || raw.officeLocation || raw.office || raw.addressText
  );

  const email = raw.email || raw.contactEmail || raw.mail || raw.supportEmail || raw.emailAddress || '';
  const phone = raw.phone || raw.contactPhone || raw.phoneNo || raw.contactNumber || raw.telephone || raw.mobile || '';
  const facebookUrl = raw.facebookUrl || raw.facebook || raw.fb || raw.fbUrl || '';
  const instagramUrl = raw.instagramUrl || raw.instagram || raw.insta || raw.instaUrl || '';
  const linkedinUrl = raw.linkedinUrl || raw.linkedin || raw.linkedinProfile || '';
  const youtubeUrl = raw.youtubeUrl || raw.youtube || raw.yt || raw.ytUrl || '';
  const twitterUrl = raw.twitterUrl || raw.twitter || raw.x || raw.xUrl || '';
  const githubUrl = raw.githubUrl || raw.github || '';

  const siteName = raw.siteName || raw.organizationName || raw.orgName || raw.title || raw.name || '';
  const description = extractTextContent(
    raw.description || raw.tagline || raw.slogan || raw.motto || raw.about || raw.contentMarkdown || raw.bodyRichText || raw.content || raw.bio
  );

  // Socials map/array fallback if individual fields not present
  const socials = raw.socialLinks || raw.socials || raw.social_links;
  let finalFb = facebookUrl;
  let finalInsta = instagramUrl;
  let finalLinkedin = linkedinUrl;
  let finalYt = youtubeUrl;
  let finalTwitter = twitterUrl;
  let finalGithub = githubUrl;

  if (socials && typeof socials === 'object' && !Array.isArray(socials)) {
    finalFb = finalFb || socials.facebook || socials.fb || '';
    finalInsta = finalInsta || socials.instagram || socials.insta || '';
    finalLinkedin = finalLinkedin || socials.linkedin || '';
    finalYt = finalYt || socials.youtube || socials.yt || '';
    finalTwitter = finalTwitter || socials.twitter || socials.x || '';
    finalGithub = finalGithub || socials.github || '';
  } else if (Array.isArray(socials)) {
    socials.forEach((item: any) => {
      if (!item) return;
      const platform = (item.platform || item.name || item.type || '').toLowerCase();
      const url = item.url || item.link || item.href || '';
      if (platform.includes('facebook') || platform === 'fb') finalFb = finalFb || url;
      if (platform.includes('instagram') || platform === 'insta') finalInsta = finalInsta || url;
      if (platform.includes('linkedin')) finalLinkedin = finalLinkedin || url;
      if (platform.includes('youtube') || platform === 'yt') finalYt = finalYt || url;
      if (platform.includes('twitter') || platform === 'x') finalTwitter = finalTwitter || url;
      if (platform.includes('github')) finalGithub = finalGithub || url;
    });
  }

  const newsletterUrl = raw.newsletterUrl || raw.newsletterLink || raw.googleFormUrl || raw.formUrl || raw.joinUrl || raw.newsletter || raw.registrationUrl || '';
  const newsletterLabel = raw.newsletterLabel || raw.newsletterText || raw.newsletterTitle || raw.actionText || '';
  const copyrightText = raw.copyrightText || raw.copyright || raw.footerText || '';
  const updatedAt = typeof raw.updatedAt === 'number'
    ? raw.updatedAt
    : typeof raw.updatedAt?.toMillis === 'function'
      ? raw.updatedAt.toMillis()
      : undefined;

  let quickLinks: { label: string; href: string }[] | undefined = undefined;
  if (Array.isArray(raw.quickLinks || raw.quick_links)) {
    quickLinks = (raw.quickLinks || raw.quick_links).map((l: any) => ({
      label: l.label || l.title || l.name || '',
      href: l.href || l.url || l.link || '#'
    })).filter((l: any) => l.label);
  }

  let resourceLinks: { label: string; href: string }[] | undefined = undefined;
  if (Array.isArray(raw.resourceLinks || raw.resources || raw.resource_links)) {
    resourceLinks = (raw.resourceLinks || raw.resources || raw.resource_links).map((l: any) => ({
      label: l.label || l.title || l.name || '',
      href: l.href || l.url || l.link || '#'
    })).filter((l: any) => l.label);
  }

  return {
    ...raw,
    address: address || undefined,
    location: address || undefined,
    email: email || undefined,
    phone: phone || undefined,
    facebookUrl: finalFb || undefined,
    instagramUrl: finalInsta || undefined,
    linkedinUrl: finalLinkedin || undefined,
    youtubeUrl: finalYt || undefined,
    twitterUrl: finalTwitter || undefined,
    githubUrl: finalGithub || undefined,
    updatedAt,
    siteName: siteName || undefined,
    description: description || undefined,
    tagline: description || undefined,
    newsletterUrl: newsletterUrl || undefined,
    newsletterLabel: newsletterLabel || undefined,
    copyrightText: copyrightText || undefined,
    quickLinks: quickLinks && quickLinks.length > 0 ? quickLinks : undefined,
    resourceLinks: resourceLinks && resourceLinks.length > 0 ? resourceLinks : undefined,
  };
}
