import React from 'react';
import { SlicingResult } from '../types';

interface GalleryProps {
  history: SlicingResult[];
  onSelect: (item: SlicingResult) => void;
}

const Gallery: React.FC<GalleryProps> = ({ history, onSelect }) => {
  if (history.length === 0) return null;

  return (
    <div className="mt-8 border-t border-gray-200 pt-6">
      <h3 className="text-sm font-semibold text-gray-500 mb-4 px-1 uppercase tracking-wider">历史记录</h3>
      <div className="flex gap-4 overflow-x-auto gallery-scroll pb-4 px-1">
        {history.map((item) => (
          <div
            key={item.id}
            onClick={() => onSelect(item)}
            className="flex-shrink-0 w-24 h-24 rounded-xl overflow-hidden cursor-pointer hover:ring-2 hover:ring-primary transition-all relative group shadow-sm bg-white border border-gray-100"
          >
            <img
              src={item.originalImage}
              alt="history"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <span className="text-white text-xs font-medium">{item.gridType}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Gallery;