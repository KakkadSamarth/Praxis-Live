import { ALLOWED_OCCUPATION_IDS, OCCUPATIONS_BY_ID } from '../../src/shared/questions.js';
import { SCHEME_IDS } from '../../src/shared/schemes.js';

const MAX_FEED_ITEMS = 12;
const MAX_SSE_CLIENTS = 25;

function createEmptySchemeCounts() {
  return Object.fromEntries(SCHEME_IDS.map((id) => [id, 0]));
}

function createEmptyOccupationCounts() {
  return Object.fromEntries(ALLOWED_OCCUPATION_IDS.map((id) => [id, 0]));
}

/**
 * Formats an anonymous live-feed item from non-identifying fields only.
 */
export function buildFeedItem({ occupation, state, createdAt }) {
  const occ = OCCUPATIONS_BY_ID[occupation] || { label: 'Attendee', emoji: '✨' };
  const article = /^[aeiou]/i.test(occ.label) ? 'An' : 'A';
  const roleLabel = occ.label.toLowerCase();
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    emoji: occ.emoji,
    text: `${article} ${roleLabel} from ${state} just joined`,
    createdAt: createdAt || new Date().toISOString()
  };
}

/**
 * Holds live aggregate statistics for the active (or latest) session and manages SSE listeners.
 */
export class PollState {
  constructor() {
    this.resetState(null, false);
    this.sseClients = new Set();
  }

  resetState(sessionCode = null, isActive = false) {
    this.sessionCode = sessionCode;
    this.isActive = Boolean(isActive);
    this.totalCount = 0;
    this.schemeCounts = createEmptySchemeCounts();
    this.areaCounts = { rural: 0, urban: 0 };
    this.occupationCounts = createEmptyOccupationCounts();
    this.recentFeed = [];
    this.lastUpdatedAt = null;
  }

  /**
   * Hydrates state from database aggregates on server boot or session switch.
   */
  hydrate(snapshot) {
    this.sessionCode = snapshot.sessionCode ?? null;
    this.isActive = Boolean(snapshot.isActive);
    this.totalCount = Number(snapshot.totalCount) || 0;

    this.schemeCounts = createEmptySchemeCounts();
    for (const id of SCHEME_IDS) {
      this.schemeCounts[id] = Number(snapshot.schemeCounts?.[id]) || 0;
    }

    this.areaCounts = {
      rural: Number(snapshot.areaCounts?.rural) || 0,
      urban: Number(snapshot.areaCounts?.urban) || 0
    };

    this.occupationCounts = createEmptyOccupationCounts();
    for (const id of ALLOWED_OCCUPATION_IDS) {
      this.occupationCounts[id] = Number(snapshot.occupationCounts?.[id]) || 0;
    }

    this.recentFeed = Array.isArray(snapshot.recentFeed)
      ? snapshot.recentFeed.slice(0, MAX_FEED_ITEMS)
      : [];
    this.lastUpdatedAt = snapshot.lastUpdatedAt || null;
  }

  /**
   * Records a newly validated answer into memory and pushes an SSE update to /screen.
   */
  recordAnswer({ state, area, occupation, matchedSchemes, createdAt }) {
    this.totalCount += 1;
    if (area === 'rural' || area === 'urban') {
      this.areaCounts[area] += 1;
    }
    if (Object.hasOwn(this.occupationCounts, occupation)) {
      this.occupationCounts[occupation] += 1;
    }
    for (const schemeId of matchedSchemes) {
      if (Object.hasOwn(this.schemeCounts, schemeId)) {
        this.schemeCounts[schemeId] += 1;
      }
    }

    const feedItem = buildFeedItem({ occupation, state, createdAt });
    this.recentFeed = [feedItem, ...this.recentFeed].slice(0, MAX_FEED_ITEMS);
    this.lastUpdatedAt = feedItem.createdAt;

    this.broadcast('update', {
      ...this.getSnapshot(),
      feedItem
    });
  }

  getSnapshot() {
    return {
      sessionCode: this.sessionCode,
      isActive: this.isActive,
      totalCount: this.totalCount,
      schemeCounts: { ...this.schemeCounts },
      areaCounts: { ...this.areaCounts },
      occupationCounts: { ...this.occupationCounts },
      recentFeed: [...this.recentFeed],
      lastUpdatedAt: this.lastUpdatedAt
    };
  }

  addSseClient(res) {
    if (this.sseClients.size >= MAX_SSE_CLIENTS) {
      return false;
    }
    this.sseClients.add(res);
    return true;
  }

  removeSseClient(res) {
    this.sseClients.delete(res);
  }

  broadcast(eventName, payload) {
    if (this.sseClients.size === 0) return;
    const frame = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
    for (const client of this.sseClients) {
      try {
        client.write(frame);
      } catch {
        this.sseClients.delete(client);
      }
    }
  }

  broadcastSnapshot() {
    this.broadcast('snapshot', this.getSnapshot());
  }

  sendHeartbeat() {
    if (this.sseClients.size === 0) return;
    for (const client of this.sseClients) {
      try {
        client.write(': heartbeat\n\n');
      } catch {
        this.sseClients.delete(client);
      }
    }
  }
}
