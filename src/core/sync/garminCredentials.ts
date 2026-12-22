import { APP_CONSTANTS } from '../constants';

export interface GarminCredentialStatus {
  hasApiKey: boolean;
  hasAccessToken: boolean;
  maskedApiKey: string | null;
  updatedAtISO?: string;
}

export interface GarminCredentialValidation {
  valid: boolean;
  errors: string[];
}

const META_STORAGE_KEY = 'bigdawg.garmin.meta';

function maskSecret(value: string): string {
  const trimmed = value.trim();
  if (trimmed.length <= 6) return '••••••';
  return `${trimmed.slice(0, 3)}••••${trimmed.slice(-3)}`;
}

export function validateGarminCredentials(input: {
  apiKey?: string;
  accessToken?: string;
}): GarminCredentialValidation {
  const errors: string[] = [];
  const key = input.apiKey?.trim() ?? '';
  const token = input.accessToken?.trim() ?? '';

  if (!key && !token) {
    errors.push('Provide at least a Garmin Personal API key or access token.');
  }
  if (/\s/.test(key)) {
    errors.push('API key cannot contain whitespace.');
  }
  if (/\s/.test(token)) {
    errors.push('Access token cannot contain whitespace.');
  }

  return { valid: errors.length === 0, errors };
}

export class GarminCredentialGuardrail {
  private readonly storage: Storage | null;

  constructor(storage?: Storage) {
    if (storage) {
      this.storage = storage;
    } else if (typeof window !== 'undefined' && window.localStorage) {
      this.storage = window.localStorage;
    } else {
      this.storage = null;
    }
  }

  save(input: { apiKey?: string; accessToken?: string }): GarminCredentialStatus {
    const validation = validateGarminCredentials(input);
    if (!validation.valid) {
      throw new Error(validation.errors.join(' '));
    }
    if (!this.storage) {
      throw new Error('Browser storage is unavailable in this context.');
    }

    const key = input.apiKey?.trim();
    const token = input.accessToken?.trim();

    if (key) {
      this.storage.setItem(APP_CONSTANTS.garminKeyStorageKey, key);
    }
    if (token) {
      this.storage.setItem(APP_CONSTANTS.garminTokenStorageKey, token);
    }

    const updatedAtISO = new Date().toISOString();
    this.storage.setItem(META_STORAGE_KEY, JSON.stringify({ updatedAtISO }));
    return this.getStatus();
  }

  getStatus(): GarminCredentialStatus {
    if (!this.storage) {
      return { hasApiKey: false, hasAccessToken: false, maskedApiKey: null };
    }
    const key = this.storage.getItem(APP_CONSTANTS.garminKeyStorageKey)?.trim() ?? '';
    const token = this.storage.getItem(APP_CONSTANTS.garminTokenStorageKey)?.trim() ?? '';
    const metaRaw = this.storage.getItem(META_STORAGE_KEY);

    let updatedAtISO: string | undefined;
    if (metaRaw) {
      try {
        updatedAtISO = (JSON.parse(metaRaw) as { updatedAtISO?: string }).updatedAtISO;
      } catch {
        updatedAtISO = undefined;
      }
    }

    return {
      hasApiKey: key.length > 0,
      hasAccessToken: token.length > 0,
      maskedApiKey: key.length > 0 ? maskSecret(key) : null,
      updatedAtISO,
    };
  }

  /**
   * Internal-only reader for the Garmin sync client.
   * Never pass the return value into UI state, error messages, or backups.
   */
  readForSync(): { apiKey?: string; accessToken?: string } {
    if (!this.storage) return {};
    return {
      apiKey: this.storage.getItem(APP_CONSTANTS.garminKeyStorageKey)?.trim() || undefined,
      accessToken: this.storage.getItem(APP_CONSTANTS.garminTokenStorageKey)?.trim() || undefined,
    };
  }

  clear(): void {
    if (!this.storage) return;
    this.storage.removeItem(APP_CONSTANTS.garminKeyStorageKey);
    this.storage.removeItem(APP_CONSTANTS.garminTokenStorageKey);
    this.storage.removeItem(META_STORAGE_KEY);
  }
}

export function sanitizeErrorMessage(err: unknown, secrets: Array<string | undefined>): string {
  let message = err instanceof Error ? err.message : String(err);
  for (const secret of secrets) {
    if (secret && secret.length >= 4) {
      message = message.split(secret).join('[REDACTED]');
    }
  }
  return message;
}