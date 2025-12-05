import React from 'react';
import { User, UserRole } from '../types';

interface NavbarProps {
  user: User | null;
  onLogout: () => void;
  onNavigate: (page: string) => void;
  currentPage: string;
}

const Navbar: React.FC<NavbarProps> = ({ user, onLogout, onNavigate, currentPage }) => {
  return (
    <nav className="fixed top-0 left-0 w-full z-50 glass-panel border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          <div className="flex-shrink-0 cursor-pointer" onClick={() => onNavigate('home')}>
            <span className="font-serif text-2xl font-bold text-gold-400 tracking-widest">LUXE ESTATE</span>
          </div>
          
          <div className="hidden md:block">
            <div className="ml-10 flex items-baseline space-x-8">
              <button 
                onClick={() => onNavigate('home')}
                className={`${currentPage === 'home' ? 'text-gold-400' : 'text-gray-300 hover:text-white'} px-3 py-2 rounded-md text-sm font-medium transition-colors duration-300 uppercase tracking-wide`}
              >
                Properties
              </button>
              {user && (
                <button 
                  onClick={() => onNavigate('dashboard')}
                  className={`${currentPage === 'dashboard' ? 'text-gold-400' : 'text-gray-300 hover:text-white'} px-3 py-2 rounded-md text-sm font-medium transition-colors duration-300 uppercase tracking-wide`}
                >
                  Dashboard
                </button>
              )}
              {user?.role === UserRole.ADMIN && (
                <button 
                  onClick={() => onNavigate('admin')}
                  className={`${currentPage === 'admin' ? 'text-gold-400' : 'text-emerald-400 hover:text-emerald-300'} px-3 py-2 rounded-md text-sm font-bold transition-colors duration-300 uppercase tracking-wide border border-transparent hover:border-emerald-500/30`}
                >
                  Admin Panel
                </button>
              )}
               <button 
                onClick={() => onNavigate('docs')}
                className={`${currentPage === 'docs' ? 'text-gold-400' : 'text-gray-400 hover:text-white'} px-3 py-2 rounded-md text-sm font-medium transition-colors duration-300 uppercase tracking-wide`}
              >
                Docs
              </button>
              <button 
                onClick={() => onNavigate('tests')}
                className={`${currentPage === 'tests' ? 'text-gold-400' : 'text-gray-400 hover:text-white'} px-3 py-2 rounded-md text-sm font-medium transition-colors duration-300 uppercase tracking-wide`}
              >
                Tests
              </button>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {user ? (
              <div className="flex items-center gap-4">
                <span className="text-gray-300 text-sm hidden sm:block">Welcome, {user.name}</span>
                <button 
                  onClick={onLogout}
                  className="bg-red-500/20 hover:bg-red-500/40 text-red-200 px-4 py-2 rounded-full text-xs uppercase tracking-wider transition-all border border-red-500/30"
                >
                  Logout
                </button>
              </div>
            ) : (
              <button 
                onClick={() => onNavigate('login')}
                className="bg-gold-500 hover:bg-gold-600 text-luxury-900 px-6 py-2 rounded-full font-bold text-sm uppercase tracking-wider transition-all shadow-[0_0_15px_rgba(212,175,55,0.3)] hover:shadow-[0_0_25px_rgba(212,175,55,0.5)]"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;