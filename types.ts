
// 2.2.1 OOP Requirement & Data Structures

export enum UserRole {
  ADMIN = 'ADMIN',
  USER = 'USER',
}

export enum BookingStatus {
  PENDING = 'PENDING',
  PENDING_CONFIRMATION = 'PENDING_CONFIRMATION',
  PAID = 'PAID',
  CANCELED = 'CANCELED',
}

export enum PaymentProvider {
  STRIPE = 'STRIPE',
  BKASH = 'BKASH',
}

export interface ICategoryNode {
  id: string;
  name: string;
  children: ICategoryNode[];
}

// User Class
export class User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  bookings: Booking[];

  constructor(id: string, email: string, name: string, role: UserRole = UserRole.USER) {
    this.id = id;
    this.email = email;
    this.name = name;
    this.role = role;
    this.bookings = [];
  }

  addBooking(booking: Booking) {
    this.bookings.push(booking);
  }
}

// Property Class
export class Property {
  id: string;
  name: string;
  slug: string;
  description: string;
  location: string;
  price: number;
  bedrooms: number;
  bathrooms: number;
  amenities: string[];
  status: 'active' | 'inactive';
  categoryId: string;
  images: string[];
  createdAt: Date;
  updatedAt: Date;

  constructor(data: Partial<Property>) {
    this.id = data.id || crypto.randomUUID();
    this.name = data.name || '';
    this.slug = data.slug || '';
    this.description = data.description || '';
    this.location = data.location || '';
    this.price = data.price || 0;
    this.bedrooms = data.bedrooms || 0;
    this.bathrooms = data.bathrooms || 0;
    this.amenities = data.amenities || [];
    this.status = data.status || 'active';
    this.categoryId = data.categoryId || 'residential';
    this.images = data.images || [];
    this.createdAt = data.createdAt ? new Date(data.createdAt) : new Date();
    this.updatedAt = data.updatedAt ? new Date(data.updatedAt) : new Date();
  }
}

// Booking Class
export class Booking {
  id: string;
  userId: string;
  propertyId: string;
  
  // 2.2.3 Algorithm Requirement: Booking totals/subtotals
  subtotal: number;
  tax: number;
  totalAmount: number;
  
  status: BookingStatus;
  date: string;
  createdAt: Date;
  updatedAt: Date;

  constructor(userId: string, propertyId: string, basePrice: number, date: string) {
    this.id = crypto.randomUUID();
    this.userId = userId;
    this.propertyId = propertyId;
    this.date = date;
    
    // Algorithm: Calculate totals
    this.subtotal = basePrice; 
    this.tax = basePrice * 0.15; // 15% Tax & Concierge Fees
    this.totalAmount = this.subtotal + this.tax;
    
    this.status = BookingStatus.PENDING;
    this.createdAt = new Date();
    this.updatedAt = new Date();
  }

  markPaid() {
    this.status = BookingStatus.PAID;
    this.updatedAt = new Date();
  }

  cancel() {
    this.status = BookingStatus.CANCELED;
    this.updatedAt = new Date();
  }
}

// Payment Interface for Strategy Pattern
export interface PaymentStrategy {
  processPayment(amount: number): Promise<{ success: boolean; transactionId?: string; message: string }>;
  getProviderName(): PaymentProvider;
}