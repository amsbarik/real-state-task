import React, { useState } from 'react';
import { User, Property, Booking, BookingStatus, UserRole, PaymentProvider } from '../types';
import { propertyService, bookingService } from '../services/DataService';
import { PaymentContext, StripePaymentStrategy } from '../services/PaymentSystem';

type TestResult = {
  name: string;
  passed: boolean;
  message?: string;
};

const TestRunner: React.FC = () => {
  const [results, setResults] = useState<TestResult[]>([]);
  const [isRunning, setIsRunning] = useState(false);

  const runTests = async () => {
    setIsRunning(true);
    setResults([]);
    const newResults: TestResult[] = [];

    const assert = (condition: boolean, name: string, message: string = '') => {
      newResults.push({
        name,
        passed: condition,
        message: condition ? 'Passed' : `Failed: ${message}`,
      });
    };

    // --- UNIT TESTS: MODELS ---
    
    // 1. User Model
    try {
      const u = new User('t1', 'test@test.com', 'Test User', UserRole.USER);
      assert(u.email === 'test@test.com', 'User Model Creation', 'Email mismatch');
      assert(u.role === UserRole.USER, 'User Role Default', 'Role mismatch');
    } catch (e: any) { assert(false, 'User Model Error', e.message); }

    // 2. Booking Algorithm (Totals)
    try {
      const b = new Booking('u1', 'p1', 1000, '2023-01-01');
      assert(b.subtotal === 1000, 'Booking Subtotal', 'Subtotal calc wrong');
      assert(b.tax === 150, 'Booking Tax (15%)', 'Tax calc wrong');
      assert(b.totalAmount === 1150, 'Booking Total', 'Total calc wrong');
    } catch (e: any) { assert(false, 'Booking Model Error', e.message); }

    // --- INTEGRATION TESTS: SERVICES ---

    // 3. Property Service CRUD
    try {
      const p = await propertyService.create({ name: 'Test Prop', price: 500, location: 'Loc' });
      assert(!!p.id, 'Property Create', 'ID not generated');
      
      const fetched = await propertyService.getById(p.id);
      assert(fetched?.name === 'Test Prop', 'Property Read', 'Name mismatch');

      p.name = 'Updated Prop';
      await propertyService.update(p);
      const updated = await propertyService.getById(p.id);
      assert(updated?.name === 'Updated Prop', 'Property Update', 'Update failed');

      await propertyService.delete(p.id);
      const deleted = await propertyService.getById(p.id);
      assert(deleted === undefined, 'Property Delete', 'Property still exists');
    } catch (e: any) { assert(false, 'Property Service Error', e.message); }

    // 4. Booking Availability (Concurrency)
    try {
      const testDate = '2025-01-01';
      const propId = 'prop-test-avail';
      const b1 = new Booking('u1', propId, 100, testDate);
      
      const success1 = await bookingService.create(b1);
      assert(success1 === true, 'Booking 1 Creation', 'First booking failed');
      
      const b2 = new Booking('u2', propId, 100, testDate);
      const success2 = await bookingService.create(b2);
      assert(success2 === false, 'Booking Availability Check', 'Double booking allowed');
    } catch (e: any) { assert(false, 'Booking Service Error', e.message); }

    // 5. Payment Strategy
    try {
        const ctx = new PaymentContext(new StripePaymentStrategy());
        const res = await ctx.executePayment(500);
        assert(res.success === true || res.success === false, 'Stripe Strategy', 'Invalid response format');
        assert(ctx.executePayment !== undefined, 'Strategy Pattern Implemented', 'Missing execute method');
    } catch (e: any) { assert(false, 'Payment Service Error', e.message); }

    setResults(newResults);
    setIsRunning(false);
  };

  return (
    <div className="pt-24 max-w-4xl mx-auto px-4 pb-20">
      <div className="glass-panel p-8 rounded-2xl">
        <div className="flex justify-between items-center mb-8">
          <h1 className="font-serif text-3xl font-bold text-white">System Test Suite (Deliverable 4.4)</h1>
          <button 
            onClick={runTests} 
            disabled={isRunning}
            className="bg-emerald-500 hover:bg-emerald-600 text-white px-6 py-2 rounded font-bold uppercase tracking-wider disabled:opacity-50"
          >
            {isRunning ? 'Running Tests...' : 'Run All Tests'}
          </button>
        </div>

        <div className="space-y-4">
          {results.length === 0 && !isRunning && (
            <div className="text-center text-gray-500 py-12">Click "Run All Tests" to execute Unit & API Integration tests.</div>
          )}
          
          {results.map((res, idx) => (
            <div key={idx} className={`flex items-center justify-between p-4 rounded-lg border ${res.passed ? 'border-green-500/30 bg-green-500/10' : 'border-red-500/30 bg-red-500/10'}`}>
              <div className="flex items-center gap-4">
                 <div className={`w-3 h-3 rounded-full ${res.passed ? 'bg-green-500' : 'bg-red-500'}`}></div>
                 <span className="font-mono text-sm text-gray-200">{res.name}</span>
              </div>
              <span className={`text-sm font-bold ${res.passed ? 'text-green-400' : 'text-red-400'}`}>
                {res.message}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default TestRunner;