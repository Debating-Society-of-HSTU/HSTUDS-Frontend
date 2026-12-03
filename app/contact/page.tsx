import { getCachedFooterInfo } from '@/lib/data';
import { ContactClient } from './contact-client';

export const revalidate = 86400;

export default async function ContactPage() {
  const contactInfo = await getCachedFooterInfo();
  return <ContactClient contactInfo={contactInfo} />;
}
