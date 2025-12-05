import React from 'react';

const Documentation: React.FC = () => {
  return (
    <div className="pt-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 space-y-16">
      
      {/* Header */}
      <div className="text-center mb-16">
        <h1 className="font-serif text-4xl font-bold text-white mb-4">Technical Documentation</h1>
        <p className="text-gray-400">Project Architecture, Schema, and Deliverables</p>
      </div>

      {/* 4.1 System Architecture */}
      <section className="glass-panel p-8 rounded-2xl">
        <h2 className="font-serif text-2xl font-bold text-gold-400 mb-8 border-b border-white/10 pb-4">1. System Architecture</h2>
        <div className="flex flex-col md:flex-row gap-8 items-center justify-center p-8 bg-luxury-800/50 rounded-xl">
          <div className="text-center space-y-2">
             <div className="w-32 h-20 mx-auto border-2 border-blue-400 rounded-lg flex items-center justify-center bg-blue-900/20 text-blue-300 font-bold">Client<br/>(React/Next)</div>
             <div className="text-xs text-gray-500">Three.js / Tailwind</div>
          </div>
          <div className="h-12 w-0.5 bg-gray-600 md:w-12 md:h-0.5"></div>
          <div className="text-center space-y-2">
             <div className="w-32 h-20 mx-auto border-2 border-emerald-400 rounded-lg flex items-center justify-center bg-emerald-900/20 text-emerald-300 font-bold">API Gateway<br/>(Django)</div>
             <div className="text-xs text-gray-500">REST Framework</div>
          </div>
           <div className="h-12 w-0.5 bg-gray-600 md:w-12 md:h-0.5"></div>
           <div className="space-y-4">
             <div className="w-32 h-16 border-2 border-purple-400 rounded-lg flex items-center justify-center bg-purple-900/20 text-purple-300 font-bold text-sm">PostgreSQL<br/>(Users/Props)</div>
             <div className="w-32 h-16 border-2 border-red-400 rounded-lg flex items-center justify-center bg-red-900/20 text-red-300 font-bold text-sm">Redis<br/>(Cache)</div>
           </div>
        </div>
        <p className="mt-4 text-sm text-gray-400">
          The architecture follows a clean separation of concerns. The Frontend (React SPA) communicates via REST API to the Django Backend. 
          Heavy read operations for Category Trees are cached via Redis (DFS Algorithm). Media is stored in S3/MongoDB (Mocked).
        </p>
      </section>

      {/* 4.1 ERD */}
      <section className="glass-panel p-8 rounded-2xl">
        <h2 className="font-serif text-2xl font-bold text-gold-400 mb-8 border-b border-white/10 pb-4">2. Entity Relationship Diagram (ERD)</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr>
                <th className="p-4 bg-white/5 rounded-tl-lg">Users</th>
                <th className="p-4 bg-white/5">Properties</th>
                <th className="p-4 bg-white/5">Bookings</th>
                <th className="p-4 bg-white/5 rounded-tr-lg">Payments</th>
              </tr>
            </thead>
            <tbody className="divide-x divide-white/10 text-gray-300">
              <tr>
                <td className="p-4 align-top bg-white/5 space-y-1">
                  <div className="text-yellow-400 font-mono">PK id (UUID)</div>
                  <div className="font-mono">email (Unique)</div>
                  <div className="font-mono">password_hash</div>
                  <div className="font-mono">role (ENUM)</div>
                </td>
                <td className="p-4 align-top space-y-1">
                  <div className="text-yellow-400 font-mono">PK id (UUID)</div>
                  <div className="font-mono">name</div>
                  <div className="font-mono">slug (Unique)</div>
                  <div className="font-mono">price (Decimal)</div>
                  <div className="font-mono">category_id (FK)</div>
                  <div className="font-mono">status (Active/Inactive)</div>
                </td>
                <td className="p-4 align-top bg-white/5 space-y-1">
                  <div className="text-yellow-400 font-mono">PK id (UUID)</div>
                  <div className="text-blue-400 font-mono">FK user_id</div>
                  <div className="text-blue-400 font-mono">FK property_id</div>
                  <div className="font-mono">total_amount</div>
                  <div className="font-mono">status (Pending/Paid)</div>
                  <div className="font-mono">date</div>
                </td>
                <td className="p-4 align-top space-y-1">
                   <div className="text-yellow-400 font-mono">PK id (UUID)</div>
                   <div className="text-blue-400 font-mono">FK booking_id</div>
                   <div className="font-mono">provider (Stripe/bKash)</div>
                   <div className="font-mono">transaction_id</div>
                   <div className="font-mono">raw_response (JSON)</div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* 4.1 Payment Flow */}
      <section className="glass-panel p-8 rounded-2xl">
        <h2 className="font-serif text-2xl font-bold text-gold-400 mb-8 border-b border-white/10 pb-4">3. Payment Flow (Strategy Pattern)</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="border border-white/10 p-6 rounded-xl">
                <h3 className="font-bold text-lg mb-4 text-[#635BFF]">Stripe Flow</h3>
                <ol className="list-decimal list-inside space-y-2 text-sm text-gray-300">
                    <li>User selects property & dates.</li>
                    <li>System calculates Subtotal + Tax.</li>
                    <li><strong>BookingService</strong> creates PENDING booking (Safe Concurrency Check).</li>
                    <li>User selects Stripe Provider.</li>
                    <li><strong>StripePaymentStrategy</strong> creates PaymentIntent via API.</li>
                    <li>User confirms on client.</li>
                    <li>Webhook updates Booking to PAID.</li>
                </ol>
            </div>
             <div className="border border-white/10 p-6 rounded-xl">
                <h3 className="font-bold text-lg mb-4 text-[#E2136E]">bKash Flow</h3>
                <ol className="list-decimal list-inside space-y-2 text-sm text-gray-300">
                    <li>User selects property & dates.</li>
                    <li>System calculates Subtotal + Tax.</li>
                    <li><strong>BookingService</strong> creates PENDING booking.</li>
                    <li>User selects bKash Provider.</li>
                    <li><strong>BkashPaymentStrategy</strong> calls GrantToken & CreatePayment API.</li>
                    <li>User enters PIN in bKash Modal.</li>
                    <li>ExecutePayment API called to capture funds.</li>
                </ol>
            </div>
        </div>
      </section>

      {/* 4.1 API Documentation */}
      <section className="glass-panel p-8 rounded-2xl">
        <h2 className="font-serif text-2xl font-bold text-gold-400 mb-8 border-b border-white/10 pb-4">4. API Documentation (REST)</h2>
        <div className="space-y-4">
            
            <div className="border border-white/10 rounded-lg overflow-hidden">
                <div className="bg-blue-900/20 px-4 py-2 flex items-center gap-4 border-b border-white/10">
                    <span className="bg-blue-500 text-white text-xs font-bold px-2 py-1 rounded">GET</span>
                    <span className="font-mono text-sm">/api/v1/properties</span>
                    <span className="text-xs text-gray-400 ml-auto">List all active properties</span>
                </div>
            </div>

            <div className="border border-white/10 rounded-lg overflow-hidden">
                <div className="bg-green-900/20 px-4 py-2 flex items-center gap-4 border-b border-white/10">
                    <span className="bg-green-500 text-white text-xs font-bold px-2 py-1 rounded">POST</span>
                    <span className="font-mono text-sm">/api/v1/bookings</span>
                    <span className="text-xs text-gray-400 ml-auto">Create a new booking</span>
                </div>
                <div className="p-4 bg-luxury-900 font-mono text-xs text-gray-300">
                    {"{ \"propertyId\": \"uuid\", \"date\": \"YYYY-MM-DD\", \"userId\": \"uuid\" }"}
                </div>
            </div>

            <div className="border border-white/10 rounded-lg overflow-hidden">
                <div className="bg-purple-900/20 px-4 py-2 flex items-center gap-4 border-b border-white/10">
                    <span className="bg-purple-500 text-white text-xs font-bold px-2 py-1 rounded">POST</span>
                    <span className="font-mono text-sm">/api/v1/payments/execute</span>
                    <span className="text-xs text-gray-400 ml-auto">Process payment via Strategy</span>
                </div>
                <div className="p-4 bg-luxury-900 font-mono text-xs text-gray-300">
                    {"{ \"bookingId\": \"uuid\", \"provider\": \"STRIPE | BKASH\" }"}
                </div>
            </div>

        </div>
      </section>

    </div>
  );
};

export default Documentation;