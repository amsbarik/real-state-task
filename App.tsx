import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import PropertyCard from './components/PropertyCard';
import Concierge from './components/Concierge';
import ThreeView from './components/ThreeView';
import Documentation from './components/Documentation';
import TestRunner from './components/TestRunner';
import { propertyService, bookingService, getRecommendedCategoriesDFS, getLeafCategories } from './services/DataService';
import { PaymentContext, StripePaymentStrategy, BkashPaymentStrategy, WebhookSimulator } from './services/PaymentSystem';
import { User, Property, Booking, PaymentProvider, UserRole, BookingStatus } from './types';
import { Logger } from './services/Logger';

// Mock Authentication Service
const login = (email: string) => {
  if (email === 'admin@luxe.com') {
    return new User('admin1', email, 'Administrator', UserRole.ADMIN);
  }
  return new User('u1', email, 'Alexander Sterling', UserRole.USER);
};

const App: React.FC = () => {
  const [page, setPage] = useState<'home' | 'details' | 'dashboard' | 'login' | 'admin' | 'docs' | 'tests'>('home');
  const [user, setUser] = useState<User | null>(null);
  
  // Property Data State
  const [allProperties, setAllProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
  const [recommendations, setRecommendations] = useState<Property[]>([]);
  
  // Admin Edit State
  const [isEditing, setIsEditing] = useState(false);
  const [editingProperty, setEditingProperty] = useState<Partial<Property>>({});
  const [amenitiesInput, setAmenitiesInput] = useState('');
  const [adminError, setAdminError] = useState('');

  // Payment State
  const [paymentStatus, setPaymentStatus] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [bookingDate, setBookingDate] = useState('');
  const [myBookings, setMyBookings] = useState<Booking[]>([]);

  // Initial Fetch
  useEffect(() => {
    refreshProperties();
  }, []);

  // Poll for booking updates if user is on dashboard (Simulating real-time webhook updates)
  useEffect(() => {
      let interval: ReturnType<typeof setInterval>;
      if (user && page === 'dashboard') {
          interval = setInterval(() => {
             loadUserBookings(user.id);
          }, 2000);
      }
      return () => clearInterval(interval);
  }, [user, page]);

  // DFS Recommendation Engine Logic
  useEffect(() => {
    const fetchRecs = async () => {
      if (selectedProperty) {
        const recommendedCategories = getRecommendedCategoriesDFS(selectedProperty.categoryId);
        const props = await propertyService.getByCategory(recommendedCategories);
        const recs = props
          .filter(p => p.id !== selectedProperty.id && p.status === 'active')
          .slice(0, 3);
        setRecommendations(recs);
      }
    };
    fetchRecs();
  }, [selectedProperty]);

  const refreshProperties = async () => {
    setLoading(true);
    try {
      const props = await propertyService.getAll();
      setAllProperties(props);
      setError(null);
    } catch (e) {
      setError("Failed to load properties. Please try again.");
      Logger.error("Failed to load properties", e);
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const emailInput = form.elements.namedItem('email') as HTMLInputElement;
    const email = emailInput.value;

    const newUser = login(email);
    setUser(newUser);
    if (newUser.role === UserRole.USER) {
        loadUserBookings(newUser.id);
    }
    setPage(newUser.role === UserRole.ADMIN ? 'admin' : 'home');
  };

  const loadUserBookings = async (userId: string) => {
    const bookings = await bookingService.getByUser(userId);
    setMyBookings(bookings);
  };

  const handlePropertyClick = (id: string) => {
    const prop = allProperties.find(p => p.id === id);
    if (prop) {
      setSelectedProperty(prop);
      setPage('details');
      setPaymentStatus('');
      setBookingDate('');
    }
  };

  // --- Admin Handlers ---
  const handleAdminEdit = (prop: Property) => {
    setEditingProperty({ ...prop });
    setAmenitiesInput(prop.amenities.join(', '));
    setAdminError('');
    setIsEditing(true);
  };

  const handleAdminCreate = () => {
    setEditingProperty({
      name: '',
      price: 0,
      location: '',
      description: '',
      bedrooms: 0,
      bathrooms: 0,
      categoryId: 'villa',
      images: ['https://picsum.photos/800/600'],
      status: 'active',
      amenities: []
    });
    setAmenitiesInput('');
    setAdminError('');
    setIsEditing(true);
  };

  const handleAdminDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this property?')) {
      try {
        await propertyService.delete(id);
        await refreshProperties();
      } catch (e) {
        alert("Failed to delete property");
      }
    }
  };

  const handleAdminSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminError('');
    
    // Client-side simple validation
    if (!editingProperty.name) {
        setAdminError("Name is required");
        return;
    }
    if ((editingProperty.price ?? -1) < 0) {
        setAdminError("Price cannot be negative");
        return;
    }

    const amenities = amenitiesInput.split(',').map(s => s.trim()).filter(s => s.length > 0);
    const slug = editingProperty.slug || editingProperty.name?.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'property-' + Date.now();
    
    const propData = { ...editingProperty, amenities, slug };

    try {
      if (editingProperty.id) {
        await propertyService.update(new Property(propData as Property));
      } else {
        await propertyService.create(propData);
      }
      setIsEditing(false);
      await refreshProperties();
    } catch (e: any) {
      setAdminError(e.message || "An error occurred while saving.");
      Logger.error("Admin Save Error", e);
    }
  };

  const handlePayment = async (provider: PaymentProvider) => {
    if (!user || !selectedProperty || !bookingDate) return;

    // Check availability async
    const available = await bookingService.isAvailable(selectedProperty.id, bookingDate);
    if (!available) {
      setPaymentStatus('Error: Property is not available on this date.');
      return;
    }

    setIsProcessing(true);
    setPaymentStatus('Initiating secure transaction...');

    let strategy;
    if (provider === PaymentProvider.STRIPE) {
      strategy = new StripePaymentStrategy();
    } else {
      strategy = new BkashPaymentStrategy();
    }

    const paymentContext = new PaymentContext(strategy);
    const booking = new Booking(user.id, selectedProperty.id, selectedProperty.price, bookingDate);
    
    try {
      const result = await paymentContext.executePayment(booking.totalAmount);
      
      if (result.success) {
        // Set as PENDING_CONFIRMATION initially
        booking.status = BookingStatus.PENDING_CONFIRMATION;
        const success = await bookingService.create(booking);
        
        if (success) {
           setPaymentStatus(`Payment Initiated. ID: ${result.transactionId}. Waiting for Confirmation...`);
           
           // Trigger Simulated Webhook
           WebhookSimulator.simulateProviderWebhook(booking.id, result.transactionId || 'unk', provider);

           // Navigate to dashboard after short delay to show "Pending" state
           setTimeout(async () => {
             await loadUserBookings(user.id);
             setPage('dashboard');
           }, 2000);

        } else {
           setPaymentStatus('Error: Property was booked by another user just now.');
        }
      } else {
        setPaymentStatus(`Failed: ${result.message}`);
      }
    } catch (e) {
      setPaymentStatus('Transaction Error');
      Logger.error("Payment Error", e);
    }
    setIsProcessing(false);
  };

  // --- Render Functions ---

  const renderHome = () => (
    <div className="pt-20">
      {/* Parallax Hero */}
      <div className="relative h-[80vh] flex items-center justify-center overflow-hidden">
        <div 
          className="absolute inset-0 z-0 bg-cover bg-center bg-fixed"
          style={{ 
            backgroundImage: 'url("https://images.unsplash.com/photo-1613490493576-7fde63acd811?q=80&w=2671&auto=format&fit=crop")',
            transform: 'scale(1.1)' 
          }}
        >
          <div className="absolute inset-0 bg-luxury-900/60 mix-blend-multiply"></div>
        </div>
        
        <div className="relative z-10 text-center p-8 max-w-4xl mx-auto animate-in slide-in-from-bottom-20 duration-1000 fade-in">
          <h1 className="font-serif text-5xl md:text-7xl font-bold text-white mb-6 leading-tight">
            Discover <span className="text-gold-400">Extraordinary</span> Living
          </h1>
          <p className="text-xl text-gray-300 mb-8 font-light tracking-wide">
            Curated collection of the world's most exclusive properties.
          </p>
          <div className="flex justify-center gap-4">
            <button onClick={() => {
              const el = document.getElementById('featured');
              el?.scrollIntoView({ behavior: 'smooth' });
            }} className="bg-gold-500 hover:bg-gold-600 text-luxury-900 px-8 py-3 rounded-none font-bold uppercase tracking-widest transition-all">
              View Listings
            </button>
          </div>
        </div>
      </div>

      {/* Featured Properties */}
      <div id="featured" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
        <div className="flex items-end justify-between mb-12">
          <div>
            <h2 className="font-serif text-3xl font-bold text-white mb-2">Featured Residences</h2>
            <div className="h-1 w-20 bg-gold-500"></div>
          </div>
        </div>
        
        {loading ? (
           <div className="text-center py-20 text-gray-400 animate-pulse">Loading Exclusive Listings...</div>
        ) : error ? (
           <div className="text-center py-20 text-red-400">{error}</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {allProperties.filter(p => p.status === 'active').map(p => (
              <PropertyCard key={p.id} property={p} onClick={handlePropertyClick} />
            ))}
          </div>
        )}
      </div>
    </div>
  );

  const renderDetails = () => {
    if (!selectedProperty) return null;
    return (
      <div className="pt-24 pb-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <button onClick={() => setPage('home')} className="mb-6 text-gray-400 hover:text-white flex items-center gap-2">
          ← Back to Collection
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Left: Images & Simluated 3D */}
          <div className="space-y-6">
            <div className="relative aspect-[4/3] rounded-2xl overflow-hidden group shadow-2xl bg-black">
              {/* 3D View Container */}
              <div className="absolute inset-0 z-0">
                  <ThreeView />
              </div>
              <div className="absolute bottom-4 left-4 z-10 bg-black/60 px-3 py-1 text-xs text-gold-400 uppercase tracking-widest rounded backdrop-blur-sm pointer-events-none">
                Interactive 3D Preview
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
               {selectedProperty.images[0] && <img src={selectedProperty.images[0]} alt="Detail" className="rounded-lg h-40 w-full object-cover" />}
               {selectedProperty.images[1] && <img src={selectedProperty.images[1]} alt="Detail" className="rounded-lg h-40 w-full object-cover" />}
            </div>
          </div>

          {/* Right: Info & Booking */}
          <div>
            <div className="mb-2 text-gold-400 font-bold uppercase tracking-widest text-sm">{selectedProperty.categoryId}</div>
            <h1 className="font-serif text-4xl font-bold text-white mb-4">{selectedProperty.name}</h1>
            <p className="text-2xl text-emerald-400 font-serif mb-6">${selectedProperty.price.toLocaleString()}</p>
            
            <p className="text-gray-300 leading-relaxed mb-8">{selectedProperty.description}</p>

            <div className="grid grid-cols-2 gap-4 mb-8">
              {selectedProperty.amenities.map(a => (
                <div key={a} className="flex items-center gap-2 text-sm text-gray-400">
                  <div className="w-1.5 h-1.5 bg-gold-500 rounded-full"></div>
                  {a}
                </div>
              ))}
            </div>

            <div className="glass-panel p-8 rounded-2xl">
              <h3 className="font-serif text-xl font-bold mb-6 border-b border-white/10 pb-4">Schedule Viewing / Purchase</h3>
              
              {!user ? (
                <div className="text-center py-6">
                  <p className="mb-4 text-gray-400">Please sign in to book this property.</p>
                  <button onClick={() => setPage('login')} className="bg-gold-500 text-luxury-900 px-6 py-2 rounded font-bold">Sign In</button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs uppercase text-gray-500 mb-1">Select Date</label>
                    <input 
                      type="date" 
                      value={bookingDate}
                      onChange={(e) => setBookingDate(e.target.value)}
                      className="w-full bg-luxury-900 border border-white/20 rounded px-4 py-3 text-white focus:border-gold-400 outline-none" 
                    />
                  </div>

                  <div className="py-4 space-y-2 border-t border-b border-white/10 my-4">
                     <div className="flex justify-between text-sm text-gray-400">
                       <span>Subtotal</span>
                       <span>${selectedProperty.price.toLocaleString()}</span>
                     </div>
                     <div className="flex justify-between text-sm text-gray-400">
                       <span>Tax & Fees (15%)</span>
                       <span>${(selectedProperty.price * 0.15).toLocaleString()}</span>
                     </div>
                     <div className="flex justify-between font-bold text-white text-lg">
                       <span>Total</span>
                       <span>${(selectedProperty.price * 1.15).toLocaleString()}</span>
                     </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <button 
                      onClick={() => handlePayment(PaymentProvider.STRIPE)}
                      disabled={isProcessing || !bookingDate}
                      className="flex items-center justify-center gap-2 bg-[#635BFF] hover:bg-[#5851df] text-white py-3 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <span>Credit Card</span>
                    </button>
                    <button 
                      onClick={() => handlePayment(PaymentProvider.BKASH)}
                      disabled={isProcessing || !bookingDate}
                      className="flex items-center justify-center gap-2 bg-[#E2136E] hover:bg-[#c90f61] text-white py-3 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <span>bKash</span>
                    </button>
                  </div>
                  
                  {paymentStatus && (
                    <div className={`mt-4 p-3 rounded text-center text-sm ${paymentStatus.includes('Success') || paymentStatus.includes('Payment Initiated') ? 'bg-green-500/20 text-green-200' : paymentStatus.includes('Initiating') ? 'bg-blue-500/20 text-blue-200' : 'bg-red-500/20 text-red-200'}`}>
                      {paymentStatus}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {recommendations.length > 0 && (
          <div className="mt-24 border-t border-white/10 pt-12">
            <h3 className="font-serif text-2xl font-bold mb-8">Curated Recommendations (DFS Algorithm)</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {recommendations.map(p => (
                <PropertyCard key={p.id} property={p} onClick={handlePropertyClick} />
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderLogin = () => (
    <div className="pt-32 flex items-center justify-center min-h-[60vh]">
      <div className="glass-panel p-8 rounded-2xl w-full max-w-md">
        <h2 className="font-serif text-3xl font-bold text-center mb-2">Welcome Back</h2>
        <p className="text-center text-gray-400 mb-8">Access your exclusive portfolio</p>
        <div className="text-xs text-center mb-4 p-2 bg-white/5 rounded text-gray-400">
           <p>Demo Users:</p>
           <p>User: user@luxe.com</p>
           <p>Admin: admin@luxe.com</p>
        </div>
        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label className="block text-xs uppercase text-gray-500 mb-1">Email Address</label>
            <input 
              name="email"
              type="email" 
              defaultValue="admin@luxe.com"
              className="w-full bg-luxury-900 border border-white/20 rounded px-4 py-3 text-white focus:border-gold-400 outline-none transition-colors"
            />
          </div>
          <div>
            <label className="block text-xs uppercase text-gray-500 mb-1">Password</label>
            <input 
              type="password" 
              defaultValue="password"
              className="w-full bg-luxury-900 border border-white/20 rounded px-4 py-3 text-white focus:border-gold-400 outline-none transition-colors"
            />
          </div>
          <button type="submit" className="w-full bg-gold-500 hover:bg-gold-600 text-luxury-900 font-bold py-3 rounded transition-colors uppercase tracking-wider">
            Sign In
          </button>
        </form>
      </div>
    </div>
  );

  const renderDashboard = () => {
    if (!user) return null;
    return (
      <div className="pt-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="font-serif text-3xl font-bold mb-8">My Portfolio</h1>
        
        {/* Helper info about webhooks */}
        <div className="mb-6 bg-blue-500/10 border border-blue-500/30 p-4 rounded text-sm text-blue-300">
          ℹ️ <strong>System Note:</strong> Payments are processed asynchronously. Status will change from 
          <span className="inline-block px-2 py-0.5 mx-1 rounded bg-yellow-500/20 text-yellow-400 text-xs">PENDING_CONFIRMATION</span> 
          to 
          <span className="inline-block px-2 py-0.5 mx-1 rounded bg-green-500/20 text-green-400 text-xs">PAID</span> 
          once the simulated Webhook is received (approx 4 seconds).
        </div>

        <div className="glass-panel rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-luxury-800 text-gold-400 text-xs uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-4 text-left">Property ID</th>
                  <th className="px-6 py-4 text-left">Date</th>
                  <th className="px-6 py-4 text-left">Status</th>
                  <th className="px-6 py-4 text-right">Subtotal</th>
                  <th className="px-6 py-4 text-right">Tax</th>
                  <th className="px-6 py-4 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {myBookings.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-8 text-center text-gray-400">
                      No active bookings found.
                    </td>
                  </tr>
                ) : (
                  myBookings.map(b => (
                    <tr key={b.id} className="hover:bg-white/5 transition-colors">
                      <td className="px-6 py-4 font-mono text-sm text-gray-300">{b.propertyId.substring(0,8)}...</td>
                      <td className="px-6 py-4 text-white">{b.date}</td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                          b.status === BookingStatus.PAID ? 'bg-green-500/20 text-green-400' : 
                          b.status === BookingStatus.PENDING_CONFIRMATION ? 'bg-yellow-500/20 text-yellow-400 animate-pulse' : 
                          'bg-gray-500/20 text-gray-400'
                        }`}>
                          {b.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right font-serif text-gray-400">
                        ${b.subtotal.toLocaleString()}
                      </td>
                      <td className="px-6 py-4 text-right font-serif text-gray-400">
                        ${b.tax.toLocaleString()}
                      </td>
                      <td className="px-6 py-4 text-right font-serif text-emerald-400">
                        ${b.totalAmount.toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  const renderAdmin = () => {
    return (
      <div className="pt-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
        <div className="flex justify-between items-center mb-8">
          <h1 className="font-serif text-3xl font-bold">Property Management</h1>
          <button 
            onClick={handleAdminCreate}
            className="bg-gold-500 hover:bg-gold-600 text-luxury-900 px-6 py-2 rounded font-bold text-sm uppercase tracking-wider"
          >
            Add Property
          </button>
        </div>

        {isEditing ? (
          <div className="glass-panel p-8 rounded-2xl animate-in slide-in-from-right-10 fade-in">
            <h2 className="text-xl font-bold mb-6">{editingProperty.id ? 'Edit Property' : 'New Property'}</h2>
            
            {adminError && (
                <div className="mb-6 bg-red-500/20 text-red-200 p-4 rounded border border-red-500/30">
                    ⚠️ {adminError}
                </div>
            )}

            <form onSubmit={handleAdminSave} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs uppercase text-gray-500 mb-1">Property Name *</label>
                  <input required type="text" value={editingProperty.name} onChange={e => setEditingProperty({...editingProperty, name: e.target.value})} className="w-full bg-luxury-900 border border-white/20 rounded px-4 py-2 text-white focus:border-gold-400 outline-none" />
                </div>
                <div>
                   <label className="block text-xs uppercase text-gray-500 mb-1">Slug (Auto-generated if empty)</label>
                   <input type="text" value={editingProperty.slug} onChange={e => setEditingProperty({...editingProperty, slug: e.target.value})} placeholder="e.g. sunset-villa" className="w-full bg-luxury-900 border border-white/20 rounded px-4 py-2 text-white focus:border-gold-400 outline-none font-mono text-sm" />
                </div>
                <div>
                  <label className="block text-xs uppercase text-gray-500 mb-1">Category</label>
                  <select 
                    value={editingProperty.categoryId} 
                    onChange={e => setEditingProperty({...editingProperty, categoryId: e.target.value})}
                    className="w-full bg-luxury-900 border border-white/20 rounded px-4 py-2 text-white focus:border-gold-400 outline-none"
                  >
                    {getLeafCategories().map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                 <div>
                  <label className="block text-xs uppercase text-gray-500 mb-1">Status</label>
                  <select 
                    value={editingProperty.status} 
                    onChange={e => setEditingProperty({...editingProperty, status: e.target.value as 'active' | 'inactive'})}
                    className="w-full bg-luxury-900 border border-white/20 rounded px-4 py-2 text-white focus:border-gold-400 outline-none"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs uppercase text-gray-500 mb-1">Price ($) *</label>
                  <input required type="number" min="0" value={editingProperty.price} onChange={e => setEditingProperty({...editingProperty, price: Number(e.target.value)})} className="w-full bg-luxury-900 border border-white/20 rounded px-4 py-2 text-white focus:border-gold-400 outline-none" />
                </div>
                <div>
                  <label className="block text-xs uppercase text-gray-500 mb-1">Location *</label>
                  <input required type="text" value={editingProperty.location} onChange={e => setEditingProperty({...editingProperty, location: e.target.value})} className="w-full bg-luxury-900 border border-white/20 rounded px-4 py-2 text-white focus:border-gold-400 outline-none" />
                </div>
                <div>
                  <label className="block text-xs uppercase text-gray-500 mb-1">Bedrooms</label>
                  <input type="number" min="0" value={editingProperty.bedrooms} onChange={e => setEditingProperty({...editingProperty, bedrooms: Number(e.target.value)})} className="w-full bg-luxury-900 border border-white/20 rounded px-4 py-2 text-white focus:border-gold-400 outline-none" />
                </div>
                <div>
                  <label className="block text-xs uppercase text-gray-500 mb-1">Bathrooms</label>
                  <input type="number" min="0" value={editingProperty.bathrooms} onChange={e => setEditingProperty({...editingProperty, bathrooms: Number(e.target.value)})} className="w-full bg-luxury-900 border border-white/20 rounded px-4 py-2 text-white focus:border-gold-400 outline-none" />
                </div>
              </div>
              <div>
                <label className="block text-xs uppercase text-gray-500 mb-1">Amenities (Comma separated)</label>
                <input type="text" value={amenitiesInput} onChange={e => setAmenitiesInput(e.target.value)} placeholder="Pool, Gym, WiFi" className="w-full bg-luxury-900 border border-white/20 rounded px-4 py-2 text-white focus:border-gold-400 outline-none" />
              </div>
              <div>
                <label className="block text-xs uppercase text-gray-500 mb-1">Description</label>
                <textarea required rows={4} value={editingProperty.description} onChange={e => setEditingProperty({...editingProperty, description: e.target.value})} className="w-full bg-luxury-900 border border-white/20 rounded px-4 py-2 text-white focus:border-gold-400 outline-none" />
              </div>
              <div>
                <label className="block text-xs uppercase text-gray-500 mb-1">Image URL (Main)</label>
                <input type="text" value={editingProperty.images?.[0] || ''} onChange={e => setEditingProperty({...editingProperty, images: [e.target.value]})} className="w-full bg-luxury-900 border border-white/20 rounded px-4 py-2 text-white focus:border-gold-400 outline-none" />
              </div>
              <div className="flex gap-4 pt-4">
                <button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2 rounded font-bold text-sm uppercase tracking-wider">Save Property</button>
                <button type="button" onClick={() => setIsEditing(false)} className="bg-white/10 hover:bg-white/20 text-white px-6 py-2 rounded font-bold text-sm uppercase tracking-wider">Cancel</button>
              </div>
            </form>
          </div>
        ) : (
          <div className="glass-panel rounded-2xl overflow-hidden">
             {loading ? <div className="p-8 text-center">Loading properties...</div> : (
              <table className="w-full">
                <thead className="bg-luxury-800 text-gold-400 text-xs uppercase tracking-wider">
                  <tr>
                    <th className="px-6 py-4 text-left">Property</th>
                    <th className="px-6 py-4 text-left">Status</th>
                    <th className="px-6 py-4 text-left">Price</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {allProperties.map(p => (
                    <tr key={p.id} className="hover:bg-white/5 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-4">
                          <img src={p.images[0]} alt="" className="w-12 h-12 rounded object-cover" />
                          <div>
                            <div className="font-bold text-white">{p.name}</div>
                            <div className="text-xs text-gray-400 uppercase">{p.categoryId}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 rounded-full text-xs font-bold ${p.status === 'active' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                          {p.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-emerald-400 font-serif">${p.price.toLocaleString()}</td>
                      <td className="px-6 py-4 text-right space-x-2">
                        <button onClick={() => handleAdminEdit(p)} className="text-blue-400 hover:text-blue-300 text-xs uppercase font-bold">Edit</button>
                        <button onClick={() => handleAdminDelete(p.id)} className="text-red-400 hover:text-red-300 text-xs uppercase font-bold">Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
             )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen pb-20 relative bg-luxury-900 text-white font-sans">
      <Navbar 
        user={user} 
        onLogout={() => { setUser(null); setPage('home'); setMyBookings([]); }} 
        onNavigate={(p) => setPage(p as any)}
        currentPage={page}
      />
      
      {page === 'home' && renderHome()}
      {page === 'details' && renderDetails()}
      {page === 'login' && renderLogin()}
      {page === 'dashboard' && renderDashboard()}
      {page === 'admin' && renderAdmin()}
      {page === 'docs' && <Documentation />}
      {page === 'tests' && <TestRunner />}

      <Concierge />
    </div>
  );
};

export default App;