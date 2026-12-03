import { getCachedLatestBlogs, getCachedPartners, getCachedUpcomingEvents } from '@/lib/data';
import { PartnersSection } from '@/components/partners-section';
import { Hero } from '@/components/home/hero';
import { KeywordMarquee, Manifesto, Stats, Pillars, StoriesAndEvents, ClosingCta } from '@/components/home/sections';

export const revalidate = 86400;

export default async function Home() {
  const [blogs, upcomingEvents, partners] = await Promise.all([
    getCachedLatestBlogs(3),
    getCachedUpcomingEvents(3),
    getCachedPartners(),
  ]);

  return (
    <div className="flex flex-col pb-12">
      <Hero />
      <KeywordMarquee />
      <Manifesto />
      <div className="flex flex-col gap-28 sm:gap-36 pt-24 sm:pt-32">
        <Stats />
        <Pillars />
        <StoriesAndEvents blogs={blogs} events={upcomingEvents} />
        <PartnersSection partners={partners} />
        <ClosingCta />
      </div>
    </div>
  );
}
