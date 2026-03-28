'use strict';

const { LessonRecapStore } = require('./lessonRecapStore');

function makeId() {
  return `recap-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

class SupabaseRecapStore {
  constructor({ supabaseUrl, serviceRoleKey, localStore }) {
    this.supabaseUrl = (supabaseUrl || '').replace(/\/+$/, '');
    this.serviceRoleKey = serviceRoleKey || '';
    this.localStore = localStore || new LessonRecapStore();
  }

  isConfigured() {
    return !!(this.supabaseUrl && this.serviceRoleKey);
  }

  async listByUser(userId) {
    const query = new URLSearchParams();
    query.set('select', '*');
    query.set('order', 'created_at.desc');
    if (userId) query.set('user_id', `eq.${userId}`);
    const rows = await this._request(`/rest/v1/lesson_recaps?${query.toString()}`);
    return (rows || []).map((row) => this._toClientRecord(this._fromRow(row)));
  }

  async getById(id) {
    const query = new URLSearchParams();
    query.set('select', '*');
    query.set('id', `eq.${id}`);
    query.set('limit', '1');
    const rows = await this._request(`/rest/v1/lesson_recaps?${query.toString()}`);
    return rows?.[0] ? this._fromRow(rows[0]) : null;
  }

  async createPending({ userId, sessionId, topic, summary }) {
    const now = new Date().toISOString();
    const row = {
      id: makeId(),
      user_id: userId || 'local-user',
      session_id: sessionId || null,
      topic: topic || 'Lesson',
      created_at: now,
      updated_at: now,
      status: 'generating',
      error: null,
      summary: summary || {},
      video: null,
      generation: null,
    };
    const created = await this._request('/rest/v1/lesson_recaps', {
      method: 'POST',
      body: row,
      prefer: 'return=representation',
    });
    return this._fromRow(created?.[0] || row);
  }

  async markReady(id, payload) {
    const patch = {
      status: 'ready',
      updated_at: new Date().toISOString(),
      error: null,
      video: payload.video || null,
      generation: payload.generation || null,
    };
    const updated = await this._request(`/rest/v1/lesson_recaps?id=eq.${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: patch,
      prefer: 'return=representation',
    });
    return updated?.[0] ? this._fromRow(updated[0]) : null;
  }

  async markFailed(id, errorMessage) {
    const patch = {
      status: 'failed',
      updated_at: new Date().toISOString(),
      error: errorMessage || 'Video generation failed',
    };
    const updated = await this._request(`/rest/v1/lesson_recaps?id=eq.${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: patch,
      prefer: 'return=representation',
    });
    return updated?.[0] ? this._fromRow(updated[0]) : null;
  }

  async saveVideoBytes({ recapId, mimeType, videoBytes }) {
    return this.localStore.saveVideoBytes({ recapId, mimeType, videoBytes });
  }

  _toClientRecord(recap) {
    return {
      id: recap.id,
      userId: recap.userId,
      sessionId: recap.sessionId,
      topic: recap.topic,
      createdAt: recap.createdAt,
      updatedAt: recap.updatedAt,
      status: recap.status,
      error: recap.error,
      summary: recap.summary,
      video: recap.video
        ? {
            playbackPath: `/api/lesson-recaps/${recap.id}/video`,
            externalUri: recap.video.externalUri ?? null,
            mimeType: recap.video.mimeType ?? null,
            sizeBytes: recap.video.sizeBytes ?? null,
          }
        : null,
      generation: recap.generation
        ? {
            model: recap.generation.model ?? null,
            prompt: recap.generation.prompt ?? null,
            operationName: recap.generation.operationName ?? null,
          }
        : null,
    };
  }

  _fromRow(row) {
    return {
      id: row.id,
      userId: row.user_id,
      sessionId: row.session_id,
      topic: row.topic,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      status: row.status,
      error: row.error,
      summary: row.summary || {},
      video: row.video || null,
      generation: row.generation || null,
    };
  }

  async _request(path, options = {}) {
    const url = `${this.supabaseUrl}${path}`;
    const response = await fetch(url, {
      method: options.method || 'GET',
      headers: {
        apikey: this.serviceRoleKey,
        Authorization: `Bearer ${this.serviceRoleKey}`,
        'Content-Type': 'application/json',
        ...(options.prefer ? { Prefer: options.prefer } : {}),
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Supabase request failed (${response.status}): ${text}`);
    }
    if (response.status === 204) return null;
    return response.json();
  }
}

module.exports = { SupabaseRecapStore };
