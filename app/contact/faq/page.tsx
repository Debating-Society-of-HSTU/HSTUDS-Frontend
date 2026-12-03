import { getCachedFaqs } from '@/lib/data';
import { FaqClient } from './faq-client';

export const revalidate = 86400;

export default async function FaqPage() {
  const faqs = await getCachedFaqs();
  return <FaqClient faqs={faqs} />;
}
