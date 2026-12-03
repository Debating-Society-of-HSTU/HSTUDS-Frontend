'use client';

import { PageHeader } from '@/components/page-header';
import Image from 'next/image';
import { motion, AnimatePresence } from 'motion/react';
import { Download, FileText, File, Video, Code } from 'lucide-react';
import { useState } from 'react';

const getIcon = (type: string) => {
  const upperType = (type || '').toUpperCase();
  if (upperType.includes('PDF')) return <FileText className="w-4 h-4" />;
  if (upperType.includes('MP4') || upperType.includes('VID')) return <Video className="w-4 h-4" />;
  if (upperType.includes('CODE') || upperType.includes('JS')) return <Code className="w-4 h-4" />;
  return <File className="w-4 h-4" />;
};

export function ResourcesClient({ resources }: { resources: any[] }) {
  const [activeFilter, setActiveFilter] = useState('All');

  const FILE_TYPES = ['All', ...Array.from(new Set(resources.map(r => r.fileType || 'Unknown')))];

  const filteredResources = activeFilter === 'All'
    ? resources
    : resources.filter(r => (r.fileType || 'Unknown') === activeFilter);

  return (
    <div className="container mx-auto px-6 max-w-7xl pb-24">
      <PageHeader title="Resources" noTopSpace />

      {resources.length === 0 && <div className="text-center py-10">No resources found.</div>}

      {resources.length > 0 && (
        <div className="flex overflow-x-auto pb-4 mb-8 gap-2 no-scrollbar">
          {FILE_TYPES.map(type => (
            <button
              key={type}
              onClick={() => setActiveFilter(type)}
              className={`whitespace-nowrap px-6 py-2.5 rounded-full font-semibold text-sm transition-all duration-300 ${
                activeFilter === type
                  ? 'bg-info-light text-white shadow-lg shadow-info-light/30'
                  : 'glass hover:bg-white/80 dark:hover:bg-white/10'
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      )}

      <motion.div layout className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        <AnimatePresence>
          {filteredResources.map((resource, idx) => (
            <motion.div
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.3 }}
              key={resource.id || idx}
              className="glass-card flex flex-col overflow-hidden group"
            >
              <div className="relative h-40 w-full">
                <Image
                  src={resource.coverImageUrl || `https://picsum.photos/seed/res${idx}/400/300`}
                  alt={resource.title}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 25vw"
                  className="object-cover group-hover:scale-105 transition-transform duration-500"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute top-3 right-3 bg-black/60 backdrop-blur-md text-white text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1">
                  {getIcon(resource.fileType)} {resource.fileType || 'Doc'}
                </div>
              </div>

              <div className="p-5 flex flex-col flex-grow">
                <div className="text-xs font-bold text-info-light uppercase tracking-wider mb-2">
                  {resource.categoryTag || 'General'}
                </div>
                <h3 className="font-bold text-lg leading-tight mb-4 group-hover:text-info-light transition-colors line-clamp-2">
                  {resource.title}
                </h3>

                {resource.fileUrl && (
                  <button onClick={() => window.open(resource.fileUrl, '_blank')} className="mt-auto flex items-center justify-center w-full py-2.5 rounded-xl bg-black/5 dark:bg-white/10 hover:bg-info-light hover:text-white transition-colors font-semibold text-sm gap-2">
                    <Download className="w-4 h-4" /> Download
                  </button>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
