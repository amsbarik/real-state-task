import React from 'react';
import { Property } from '../types';

interface PropertyCardProps {
  property: Property;
  onClick: (id: string) => void;
}

const PropertyCard: React.FC<PropertyCardProps> = ({ property, onClick }) => {
  return (
    <div 
      className="group relative overflow-hidden rounded-xl glass-panel transition-all duration-500 hover:shadow-[0_0_30px_rgba(212,175,55,0.15)] hover:-translate-y-2 cursor-pointer"
      onClick={() => onClick(property.id)}
    >
      <div className="aspect-[4/3] w-full overflow-hidden">
        <img 
          src={property.images[0]} 
          alt={property.name} 
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
        />
      </div>
      <div className="p-6">
        <div className="flex justify-between items-start mb-2">
          <span className="text-gold-400 text-xs font-bold uppercase tracking-widest">{property.categoryId}</span>
          <span className="text-emerald-400 font-serif font-bold">${property.price.toLocaleString()}</span>
        </div>
        <h3 className="font-serif text-xl font-bold text-white mb-2 group-hover:text-gold-400 transition-colors">{property.name}</h3>
        <p className="text-gray-400 text-sm mb-4 line-clamp-2">{property.description}</p>
        <div className="flex items-center gap-4 text-gray-400 text-xs uppercase tracking-wide border-t border-white/10 pt-4">
          <span className="flex items-center gap-1">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"></path></svg>
            {property.bedrooms} Beds
          </span>
          <span className="flex items-center gap-1">
             <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path></svg>
            {property.bathrooms} Baths
          </span>
          <span className="flex items-center gap-1">
             <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
             {property.location.split(',')[0]}
          </span>
        </div>
      </div>
    </div>
  );
};

export default PropertyCard;
