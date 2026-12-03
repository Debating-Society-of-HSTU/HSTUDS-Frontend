import { createHash, timingSafeEqual } from 'node:crypto';
import { revalidatePath, revalidateTag } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { CacheTag, VALID_CACHE_TAGS } from '@/lib/data';

export const dynamic = 'force-dynamic';

const VALID_TAG_SET = new Set<string>(VALID_CACHE_TAGS);

function isAuthorizedSecret(provided: string | null, expected: string): boolean {
  if (!provided) return false;
  const providedDigest = createHash('sha256').update(provided).digest();
  const expectedDigest = createHash('sha256').update(expected).digest();
  return timingSafeEqual(providedDigest, expectedDigest);
}

function extractSecret(request: NextRequest): string | null {
  const headerSecret = request.headers.get('x-revalidate-secret');
  if (headerSecret) return headerSecret;

  const authHeader = request.headers.get('authorization');
  if (authHeader) {
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    if (match?.[1]) return match[1].trim();
  }

  return null;
}

function validateTags(rawTags: string[]): { valid: true; tags: CacheTag[] } | { valid: false; invalid: string[] } {
  const invalid = rawTags.filter((tag) => !VALID_TAG_SET.has(tag));
  if (invalid.length > 0) {
    return { valid: false, invalid };
  }
  const unique = Array.from(new Set(rawTags)) as CacheTag[];
  return { valid: true, tags: unique.length > 0 ? unique : ['content'] };
}

function executeRevalidation(tags: CacheTag[]) {
  for (const tag of tags) {
    revalidateTag(tag);
  }
  revalidatePath('/', 'layout');
  return NextResponse.json({
    revalidated: true,
    tags,
    now: new Date().toISOString(),
  });
}

function checkAuth(request: NextRequest): NextResponse | null {
  const expectedSecret = process.env.REVALIDATE_SECRET;
  if (!expectedSecret) {
    return NextResponse.json({ error: 'REVALIDATE_SECRET is not configured' }, { status: 500 });
  }

  const providedSecret = extractSecret(request);
  if (!isAuthorizedSecret(providedSecret, expectedSecret)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  return null;
}

export async function POST(request: NextRequest) {
  const authError = checkAuth(request);
  if (authError) return authError;

  let rawTags: string[] = [];
  const rawBody = await request.text();
  if (rawBody.trim()) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    if (parsed !== null && typeof parsed === 'object' && 'tags' in parsed) {
      const candidate = (parsed as { tags?: unknown }).tags;
      if (candidate !== undefined) {
        if (!Array.isArray(candidate) || candidate.some((t) => typeof t !== 'string')) {
          return NextResponse.json({ error: '"tags" must be an array of strings' }, { status: 400 });
        }
        rawTags = candidate;
      }
    }
  }

  const validated = validateTags(rawTags);
  if (!validated.valid) {
    return NextResponse.json(
      { error: `Invalid tag(s): ${validated.invalid.join(', ')}`, validTags: VALID_CACHE_TAGS },
      { status: 400 }
    );
  }

  return executeRevalidation(validated.tags);
}

export async function GET(request: NextRequest) {
  const authError = checkAuth(request);
  if (authError) return authError;

  const tagsParam = request.nextUrl.searchParams.get('tags');
  const rawTags = tagsParam
    ? tagsParam
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
    : [];

  const validated = validateTags(rawTags);
  if (!validated.valid) {
    return NextResponse.json(
      { error: `Invalid tag(s): ${validated.invalid.join(', ')}`, validTags: VALID_CACHE_TAGS },
      { status: 400 }
    );
  }

  return executeRevalidation(validated.tags);
}
