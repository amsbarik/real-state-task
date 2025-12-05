import { PaymentStrategy, PaymentProvider, BookingStatus } from '../types';
import { Logger } from './Logger';
import { bookingService } from './DataService';

// 2.2.4 Design Pattern Requirement: Strategy Pattern

export class StripePaymentStrategy implements PaymentStrategy {
  async processPayment(amount: number): Promise<{ success: boolean; transactionId?: string; message: string }> {
    Logger.info('Stripe: Creating PaymentIntent', { amount });
    // Simulate Stripe API - Create Payment Intent
    await new Promise((resolve) => setTimeout(resolve, 800));
    
    const isSuccess = Math.random() > 0.1; // 90% Success rate
    
    if (isSuccess) {
      const pi_id = `pi_${Math.random().toString(36).substr(2, 14)}`;
      Logger.info('Stripe: ClientSecret generated', { pi_id });
      // In a real app, this returns a client_secret for the frontend to confirm
      return {
        success: true,
        transactionId: pi_id,
        message: 'PaymentIntent Created. Waiting for Webhook.',
      };
    } else {
      Logger.error('Stripe: API Error', { reason: 'Invalid API Key' });
      return { success: false, message: 'Stripe Connection Failed' };
    }
  }

  getProviderName(): PaymentProvider {
    return PaymentProvider.STRIPE;
  }
}

export class BkashPaymentStrategy implements PaymentStrategy {
  async processPayment(amount: number): Promise<{ success: boolean; transactionId?: string; message: string }> {
    Logger.info('bKash: Initiating Checkout', { amount });
    // Simulate bKash Grant Token & Create Payment
    await new Promise((resolve) => setTimeout(resolve, 1000));
    
    const isSuccess = Math.random() > 0.1;

    if (isSuccess) {
      const paymentID = `BK${Math.random().toString(36).substr(2, 8).toUpperCase()}`;
      Logger.info('bKash: Payment Created', { paymentID });
      return {
        success: true,
        transactionId: paymentID,
        message: 'bKash Payment Initiated. Waiting for Execution.',
      };
    } else {
      Logger.error('bKash: Token Error', { reason: 'Invalid Credentials' });
      return { success: false, message: 'bKash Gateway Error' };
    }
  }

  getProviderName(): PaymentProvider {
    return PaymentProvider.BKASH;
  }
}

export class PaymentContext {
  private strategy: PaymentStrategy;

  constructor(strategy: PaymentStrategy) {
    this.strategy = strategy;
  }

  setStrategy(strategy: PaymentStrategy) {
    this.strategy = strategy;
  }

  async executePayment(amount: number) {
    Logger.info(`Processing payment via ${this.strategy.getProviderName()}...`);
    return await this.strategy.processPayment(amount);
  }
}

// 4.3 Webhook Handler Simulation
export class WebhookSimulator {
  static async simulateProviderWebhook(bookingId: string, transactionId: string, provider: PaymentProvider) {
    Logger.info(`Webhook: Simulating async callback from ${provider}...`);
    
    // Simulate network delay between Payment Gateway and our Backend
    setTimeout(async () => {
      Logger.info(`Webhook: Received event for ${transactionId}`);
      
      // Simulate validation of signature and payload
      if (bookingId && transactionId) {
        await bookingService.updateStatus(bookingId, BookingStatus.PAID);
        Logger.info(`Webhook: Booking ${bookingId} marked as PAID via ${provider}`);
      } else {
        Logger.error(`Webhook: Invalid Payload`);
      }
    }, 4000); // 4 Seconds delay
  }
}