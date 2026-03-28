'use strict';

const fs = require('fs/promises');
const path = require('path');

function makeId() {
  return `recap-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function extFromMime(mimeType) {
  if (!mimeType) return 'mp4';
  if (mimeType.includes('mp4')) return 'mp4';
  if (mimeType.includes('webm')) return 'webm';
  if (mimeType.includes('quicktime')) return 'mov';
  return 'mp4';
}

class LessonRecapStore {
  constructor(baseDir) {
    this.baseDir = baseDir;
    this.metaPath = path.join(baseDir, 'lesson-recaps.json');
    this.videoDir = path.join(baseDir, 'videos');
    this._chain = Promise.resolve();
    this._ready = false;
  }

  async ensure() {
    if (this._ready) return;
    await fs.mkdir(this.videoDir, { recursive: true });
    try {
      await fs.access(this.metaPath);
    } catch {
      await fs.writeFile(this.metaPath, JSON.stringify({ recaps: [] }, null, 2), 'utf8');
    }
    this._ready = true;
  }

  async listByUser(userId) {
    const data = await this._readData();
    const recaps = data.recaps
      .filter((r) => !userId || r.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return recaps.map((r) => this._toClientRecord(r));
  }

  async getById(id) {
    const data = await this._readData();
    const recap = data.recaps.find((r) => r.id === id);
    return recap || null;
  }

  async createPending({ userId, sessionId, topic, summary }) {
    return this._mutate((data) => {
      const recap = {
        id: makeId(),
        userId: userId || 'local-user',
        sessionId: sessionId || null,
        topic: topic || 'Lesson',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        status: 'generating',
        error: null,
        summary: summary || {},
        video: null,
        generation: null,
      };
      data.recaps.push(recap);
      return recap;
    });
  }

  async markReady(id, payload) {
    return this._mutate((data) => {
      const recap = data.recaps.find((r) => r.id === id);
      if (!recap) return null;
      recap.status = 'ready';
      recap.updatedAt = new Date().toISOString();
      recap.error = null;
      recap.video = payload.video || null;
      recap.generation = payload.generation || null;
      return recap;
    });
  }

  async markFailed(id, errorMessage) {
    return this._mutate((data) => {
      const recap = data.recaps.find((r) => r.id === id);
      if (!recap) return null;
      recap.status = 'failed';
      recap.updatedAt = new Date().toISOString();
      recap.error = errorMessage || 'Video generation failed';
      return recap;
    });
  }

  async saveVideoBytes({ recapId, mimeType, videoBytes }) {
    await this.ensure();
    const ext = extFromMime(mimeType);
    const filename = `${recapId}.${ext}`;
    const filePath = path.join(this.videoDir, filename);
    const buffer = Buffer.from(videoBytes, 'base64');
    await fs.writeFile(filePath, buffer);
    return {
      storageType: 'file',
      path: filePath,
      filename,
      mimeType: mimeType || 'video/mp4',
      sizeBytes: buffer.byteLength,
      playbackPath: `/api/lesson-recaps/${recapId}/video`,
    };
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

  async _readData() {
    await this.ensure();
    const raw = await fs.readFile(this.metaPath, 'utf8');
    try {
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.recaps)) {
        return { recaps: [] };
      }
      return parsed;
    } catch {
      return { recaps: [] };
    }
  }

  async _writeData(data) {
    await this.ensure();
    await fs.writeFile(this.metaPath, JSON.stringify(data, null, 2), 'utf8');
  }

  async _mutate(mutator) {
    this._chain = this._chain.then(async () => {
      const data = await this._readData();
      const result = mutator(data);
      await this._writeData(data);
      return result;
    });
    return this._chain;
  }
}

module.exports = { LessonRecapStore };
