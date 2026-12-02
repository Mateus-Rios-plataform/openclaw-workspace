const secretPatterns = [
  { pattern: /sk-[A-Za-z0-9]{32,}/g, replacement: '***MASKED***' },
  { pattern: /Bearer\s+[A-Za-z0-9\-_=.]+/g, replacement: 'Bearer ***MASKED***' },
  { pattern: /OPENAI_API_KEY\s*=\s*\S+/gi, replacement: 'OPENAI_API_KEY=***MASKED***' },
  { pattern: /WHATSAPP_TOKEN\s*=\s*\S+/gi, replacement: 'WHATSAPP_TOKEN=***MASKED***' },
  { pattern: /DATABASE_URL\s*=\s*\S+/gi, replacement: 'DATABASE_URL=***MASKED***' },
  { pattern: /password\s*[:=]\s*\S+/gi, replacement: 'password=***MASKED***' },
  { pattern: /token\s*[:=]\s*\S+/gi, replacement: 'token=***MASKED***' },
  { pattern: /api[_-]?key\s*[:=]\s*\S+/gi, replacement: 'api_key=***MASKED***' },
  { pattern: /secret\s*[:=]\s*\S+/gi, replacement: 'secret=***MASKED***' },
  { pattern: /authorization\s*[:=]\s*\S+/gi, replacement: 'authorization=***MASKED***' },
  { pattern: /x-api-key\s*[:=]\s*\S+/gi, replacement: 'x-api-key=***MASKED***' },
];

export function maskSecrets(text: string): string {
  let masked = text;
  for (const { pattern, replacement } of secretPatterns) {
    masked = masked.replace(pattern, replacement);
  }
  return masked;
}

export function maskSecretsInObject<T extends Record<string, unknown>>(obj: T): T {
  const masked: Record<string, unknown> = { ...obj };
  for (const key of Object.keys(masked)) {
    const value = masked[key];
    if (typeof value === 'string') {
      masked[key] = maskSecrets(value);
    } else if (value && typeof value === 'object') {
      masked[key] = maskSecretsInObject(value as Record<string, unknown>);
    }
  }
  return masked as T;
}

export function hasSecrets(text: string): boolean {
  return secretPatterns.some(({ pattern }) => pattern.test(text));
}