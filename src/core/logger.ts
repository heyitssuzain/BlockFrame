/**
 * Lightweight structured logger with automatic secret redaction.
 */

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const SECRET_PATTERNS: RegExp[] = [
  /sk-[A-Za-z0-9_-]{12,}/g,
  /Bearer\s+[A-Za-z0-9._-]{12,}/gi,
  /AIza[0-9A-Za-z_-]{20,}/g,
  /([A-Z0-9_]*(?:API_KEY|SECRET|TOKEN|PASSWORD)[A-Z0-9_]*\s*[=:]\s*)([^\s"',]+)/gi,
];

export function redactSecrets(message: string): string {
  let sanitized = message;
  for (const pattern of SECRET_PATTERNS) {
    sanitized = sanitized.replace(pattern, (match, prefix?: string) => {
      if (prefix && match.startsWith(prefix)) {
        return `${prefix}[REDACTED]`;
      }
      return '[REDACTED]';
    });
  }
  return sanitized;
}

export interface Logger {
  debug(scope: string, message: string): void;
  info(scope: string, message: string): void;
  warn(scope: string, message: string): void;
  error(scope: string, message: string): void;
}

export function createLogger(minLevel: LogLevel = 'info'): Logger {
  const order: Record<LogLevel, number> = { debug: 0, info: 1, warn: 2, error: 3 };
  const emit = (level: LogLevel, scope: string, message: string): void => {
    if (order[level] < order[minLevel]) return;
    const line = `[${scope}] ${redactSecrets(message)}`;
    if (level === 'error') console.error(line);
    else if (level === 'warn') console.warn(line);
    else console.log(line);
  };
  return {
    debug: (s, m) => emit('debug', s, m),
    info: (s, m) => emit('info', s, m),
    warn: (s, m) => emit('warn', s, m),
    error: (s, m) => emit('error', s, m),
  };
}

export const defaultLogger = createLogger();
