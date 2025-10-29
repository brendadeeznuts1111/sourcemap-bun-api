import axios from 'axios';
import { logger } from '../utils/logger';

interface WebhookConfig {
  url: string;
  secret?: string;
  events: string[];
  retryAttempts: number;
  timeout: number;
}

export class WebhookService {
  private webhooks: Map<string, WebhookConfig> = new Map();

  registerWebhook(id: string, config: WebhookConfig): void {
    this.webhooks.set(id, config);
    logger.info('Webhook registered', { webhookId: id, url: config.url });
  }

  unregisterWebhook(id: string): void {
    this.webhooks.delete(id);
    logger.info('Webhook unregistered', { webhookId: id });
  }

  async triggerEvent(event: string, data: any): Promise<void> {
    const promises = Array.from(this.webhooks.values())
      .filter(webhook => webhook.events.includes(event) || webhook.events.includes('*'))
      .map(webhook => this.sendWebhook(webhook, event, data));

    await Promise.allSettled(promises);
  }

  private async sendWebhook(webhook: WebhookConfig, event: string, data: any): Promise<void> {
    const payload: any = {
      event,
      timestamp: new Date().toISOString(),
      data
    };

    // Add signature if secret is provided
    if (webhook.secret) {
      const signature = this.createSignature(payload, webhook.secret);
      payload.signature = signature;
    }

    for (let attempt = 1; attempt <= webhook.retryAttempts; attempt++) {
      try {
        await axios.post(webhook.url, payload, {
          timeout: webhook.timeout,
          headers: {
            'Content-Type': 'application/json',
            'User-Agent': 'BettingWorkflowAPI-Webhook/1.0'
          }
        });

        logger.info('Webhook delivered successfully', {
          url: webhook.url,
          event,
          attempt
        });
        return;
      } catch (error: any) {
        logger.warn('Webhook delivery failed', {
          url: webhook.url,
          event,
          attempt,
          error: error.message
        });

        if (attempt === webhook.retryAttempts) {
          logger.error('Webhook delivery failed permanently', {
            url: webhook.url,
            event
          });
        }

        // Exponential backoff
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
      }
    }
  }

  private createSignature(payload: any, secret: string): string {
    const crypto = require('crypto');
    const hmac = crypto.createHmac('sha256', secret);
    hmac.update(JSON.stringify(payload));
    return hmac.digest('hex');
  }

  getRegisteredWebhooks(): Array<{ id: string; config: WebhookConfig }> {
    return Array.from(this.webhooks.entries()).map(([id, config]) => ({ id, config }));
  }
}
