import { Property, ICategoryNode, Booking, BookingStatus } from '../types';
import { Logger } from './Logger';

// 2.2.2 Data Structure Requirement: Hierarchical Categories
export const categoryTree: ICategoryNode = {
  id: 'root',
  name: 'Real Estate',
  children: [
    {
      id: 'residential',
      name: 'Residential',
      children: [
        { id: 'villa', name: 'Luxury Villa', children: [] },
        { id: 'penthouse', name: 'Penthouse', children: [] },
        { id: 'mansion', name: 'Mansion', children: [] },
      ],
    },
    {
      id: 'commercial',
      name: 'Commercial',
      children: [
        { id: 'office', name: 'Premium Office', children: [] },
        { id: 'hotel', name: 'Hotel & Resort', children: [] },
      ],
    },
  ],
};

// 2.2.5 Requirement: Cache Service (Simulating Redis/Memcached)
class CacheService {
  private store: Map<string, { value: any; timestamp: number }> = new Map();
  private readonly TTL = 3600 * 1000; // 1 hour

  get(key: string): any | null {
    const item = this.store.get(key);
    if (!item) return null;
    if (Date.now() - item.timestamp > this.TTL) {
      this.store.delete(key);
      return null;
    }
    Logger.info(`Cache Hit: ${key}`);
    return item.value;
  }

  set(key: string, value: any): void {
    Logger.info(`Cache Set: ${key}`);
    this.store.set(key, { value, timestamp: Date.now() });
  }

  clear(): void {
    this.store.clear();
  }
}

const cacheService = new CacheService();
const SIMULATED_DELAY = 500; // Network latency simulation

// OOP Requirement: Property Service for Data Management
class PropertyService {
  private properties: Property[];

  constructor() {
    this.properties = [
      new Property({
        id: '1',
        name: 'The Azure Villa',
        slug: 'azure-villa',
        description: 'A stunning oceanfront villa with panoramic views, infinity pool, and private beach access. Features smart home integration and sustainable architecture.',
        location: 'Malibu, California',
        price: 5000000,
        bedrooms: 5,
        bathrooms: 6,
        amenities: ['Pool', 'Beach Access', 'Smart Home', 'Cinema', 'Wine Cellar'],
        categoryId: 'villa',
        status: 'active',
        images: ['https://picsum.photos/800/600?random=1', 'https://picsum.photos/800/600?random=2']
      }),
      new Property({
        id: '2',
        name: 'Skyline Penthouse',
        slug: 'skyline-penthouse',
        description: 'Top-floor luxury penthouse in the heart of the city. Floor-to-ceiling windows, private elevator, and rooftop terrace.',
        location: 'New York, NY',
        price: 8500000,
        bedrooms: 3,
        bathrooms: 3.5,
        amenities: ['Rooftop', 'Elevator', 'Concierge', 'Gym', 'Spa'],
        categoryId: 'penthouse',
        status: 'active',
        images: ['https://picsum.photos/800/600?random=3', 'https://picsum.photos/800/600?random=4']
      }),
      new Property({
        id: '3',
        name: 'Aspen Winter Estate',
        slug: 'aspen-estate',
        description: 'Cozy yet expansive mountain retreat. Ski-in/ski-out access, heated floors, and magnificent fireplaces.',
        location: 'Aspen, Colorado',
        price: 12000000,
        bedrooms: 7,
        bathrooms: 8,
        amenities: ['Ski Access', 'Fireplace', 'Heated Floors', 'Guest House', 'Garage'],
        categoryId: 'mansion',
        status: 'active',
        images: ['https://picsum.photos/800/600?random=5', 'https://picsum.photos/800/600?random=6']
      }),
      new Property({
        id: '4',
        name: 'Downtown Tech Hub',
        slug: 'tech-hub',
        description: 'Modern office space designed for tech unicorns. Open floor plan, nap pods, and unparalleled connectivity.',
        location: 'San Francisco, CA',
        price: 2500000,
        bedrooms: 0,
        bathrooms: 4,
        amenities: ['Fiber Internet', 'Conference Rooms', 'Cafeteria'],
        categoryId: 'office',
        status: 'active',
        images: ['https://picsum.photos/800/600?random=7', 'https://picsum.photos/800/600?random=8']
      }),
    ];
  }

  // Simulate Async REST API
  async getAll(): Promise<Property[]> {
    await new Promise(res => setTimeout(res, SIMULATED_DELAY));
    return [...this.properties];
  }

  async getById(id: string): Promise<Property | undefined> {
    await new Promise(res => setTimeout(res, SIMULATED_DELAY));
    return this.properties.find(p => p.id === id);
  }

  async create(data: Partial<Property>): Promise<Property> {
    await new Promise(res => setTimeout(res, SIMULATED_DELAY));
    
    // Data Validation
    if (!data.name || data.name.length < 3) throw new Error("Property name must be at least 3 characters.");
    if (!data.price || data.price < 0) throw new Error("Price must be a positive number.");
    if (!data.location) throw new Error("Location is required.");

    const newProp = new Property(data);
    this.properties.push(newProp);
    Logger.info('Property Created', { id: newProp.id, name: newProp.name });
    return newProp;
  }

  async update(updatedProp: Property): Promise<void> {
    await new Promise(res => setTimeout(res, SIMULATED_DELAY));
    
    // Data Validation
    if (!updatedProp.name) throw new Error("Property name cannot be empty.");
    
    const index = this.properties.findIndex(p => p.id === updatedProp.id);
    if (index !== -1) {
      updatedProp.updatedAt = new Date(); // Update timestamp
      this.properties[index] = updatedProp;
      Logger.info('Property Updated', { id: updatedProp.id });
    } else {
      throw new Error("Property not found");
    }
  }

  async delete(id: string): Promise<void> {
    await new Promise(res => setTimeout(res, SIMULATED_DELAY));
    const initialLen = this.properties.length;
    this.properties = this.properties.filter(p => p.id !== id);
    if (this.properties.length === initialLen) {
        Logger.warn('Attempted to delete non-existent property', { id });
    } else {
        Logger.info('Property Deleted', { id });
    }
  }

  async getByCategory(categoryIds: string[]): Promise<Property[]> {
    // Note: No delay here to keep recommendation engine snappy, or small delay
    return this.properties.filter(p => categoryIds.includes(p.categoryId));
  }
}

// 2.2.3 Booking & Availability Service
class BookingService {
  private bookings: Booking[] = [];

  constructor() {}

  // 2.2.3 Algorithm: Availability checking with safe concurrency simulation
  async create(booking: Booking): Promise<boolean> {
    await new Promise(res => setTimeout(res, SIMULATED_DELAY));
    
    // Critical Section: check availability immediately before write
    if (!(await this.isAvailable(booking.propertyId, booking.date))) {
      Logger.warn(`Concurrency: Booking blocked`, { prop: booking.propertyId, date: booking.date });
      return false;
    }
    this.bookings.push(booking);
    Logger.info('Booking Created', { id: booking.id, amount: booking.totalAmount });
    return true;
  }

  async isAvailable(propertyId: string, date: string): Promise<boolean> {
    // Check if any ACTIVE booking exists for this property + date combination
    // Pending bookings also block dates until they are canceled
    const collision = this.bookings.some(b => 
      b.propertyId === propertyId && 
      b.date === date && 
      b.status !== BookingStatus.CANCELED
    );
    return !collision;
  }

  async getByUser(userId: string): Promise<Booking[]> {
    await new Promise(res => setTimeout(res, SIMULATED_DELAY));
    return this.bookings.filter(b => b.userId === userId).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }

  // Support for Webhook updates
  async updateStatus(bookingId: string, status: BookingStatus): Promise<void> {
    const booking = this.bookings.find(b => b.id === bookingId);
    if (booking) {
        booking.status = status;
        booking.updatedAt = new Date();
        Logger.info(`Booking Status Updated via Webhook`, { id: bookingId, status });
    }
  }
}

export const propertyService = new PropertyService();
export const bookingService = new BookingService();

// 2.2.3 & 2.2.5 Algorithm Requirement: DFS for recommendations + Caching
export const getRecommendedCategoriesDFS = (targetCategoryId: string): string[] => {
  const cacheKey = `recommendations:dfs:${targetCategoryId}`;
  
  // 1. Check Cache
  const cachedResult = cacheService.get(cacheKey);
  if (cachedResult) {
    return cachedResult;
  }

  // 2. Perform DFS Algorithm
  const recommendations: string[] = [];
  const stack: { node: ICategoryNode; path: string[] }[] = [{ node: categoryTree, path: [] }];

  let foundParent: ICategoryNode | null = null;

  // DFS traversal
  while (stack.length > 0) {
    const { node } = stack.pop()!;
    
    if (node.children.some(child => child.id === targetCategoryId)) {
      foundParent = node;
      break;
    }

    for (const child of node.children) {
      stack.push({ node: child, path: [] });
    }
  }

  if (foundParent) {
    foundParent.children.forEach(child => {
      if (child.id !== targetCategoryId) {
        recommendations.push(child.id);
      }
    });
  }

  const result = recommendations.length > 0 ? recommendations : [targetCategoryId];

  // 3. Set Cache
  cacheService.set(cacheKey, result);
  
  return result;
};

// Helper to get all leaf categories for dropdowns
export const getLeafCategories = (): {id: string, name: string}[] => {
  const leaves: {id: string, name: string}[] = [];
  const traverse = (node: ICategoryNode) => {
    if (node.children.length === 0) {
      leaves.push({ id: node.id, name: node.name });
    } else {
      node.children.forEach(traverse);
    }
  };
  traverse(categoryTree);
  return leaves;
};