// ==============================================================================
// REAL API WEBHOOK SERVICE IMPLEMENTATION
// ==============================================================================

import { IWebhookService } from '../types';
import { WebhookConfig, WebhookDelivery } from '../../types';
import { apiClient } from './client';

export class ApiWebhookService implements IWebhookService {
  async getWebhooks(projectId: string): Promise<WebhookConfig[]> {
    try {
      const res = await apiClient.get<WebhookConfig[]>(`/projects/${projectId}/webhooks/`);
      return Array.isArray(res) ? res : [];
    } catch {
      return [];
    }
  }

  async createWebhook(projectId: string, name: string, targetUrl: string, events: any[]): Promise<WebhookConfig> {
    return await apiClient.post<WebhookConfig>(`/projects/${projectId}/webhooks/`, {
      name,
      targetUrl,
      events,
    });
  }

  async deleteWebhook(id: string): Promise<void> {
    await apiClient.delete(`/webhooks/${id}/`);
  }

  async getDeliveries(projectId?: string): Promise<WebhookDelivery[]> {
    try {
      const url = projectId ? `/projects/${projectId}/webhooks/deliveries/` : `/webhooks/deliveries/`;
      const res = await apiClient.get<WebhookDelivery[]>(url);
      return Array.isArray(res) ? res : [];
    } catch {
      return [];
    }
  }

  async testWebhook(webhookId: string): Promise<WebhookDelivery> {
    return await apiClient.post<WebhookDelivery>(`/webhooks/${webhookId}/test/`, {});
  }

  async retryDelivery(deliveryId: string): Promise<WebhookDelivery> {
    return await apiClient.post<WebhookDelivery>(`/webhooks/deliveries/${deliveryId}/retry/`, {});
  }
}

export const realWebhookService = new ApiWebhookService();

