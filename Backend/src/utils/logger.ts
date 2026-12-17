// A small structured logger. Callers pass event names and safe metadata only: never request bodies, tokens,
// passwords, answers or personal data.

export type LogLevel = 'info' | 'warn' | 'error';
export type LogFields = Readonly<Record<string, string | number | boolean | null | undefined>>;
export type Logger = Readonly<Record<LogLevel, (event: string, fields?: LogFields) => void>>;

function write(level: LogLevel, event: string, fields: LogFields = {}): void {
  const line = JSON.stringify({ time: new Date().toISOString(), level, event, ...fields });
  if (level === 'error') console.error(line);
  else console.log(line);
}

export const logger: Logger = {
  info: (event, fields) => {
    write('info', event, fields);
  },
  warn: (event, fields) => {
    write('warn', event, fields);
  },
  error: (event, fields) => {
    write('error', event, fields);
  },
};

/** A logger that discards everything; for tests. */
export const silentLogger: Logger = {
  info: () => undefined,
  warn: () => undefined,
  error: () => undefined,
};

export function describeError(error: unknown): LogFields {
  if (error instanceof Error) {
    const code = (error as { code?: unknown }).code;
    return {
      error: error.name,
      detail: error.message,
      code: typeof code === 'string' ? code : undefined,
      stack: error.stack,
    };
  }
  return { error: 'NonError', detail: String(error) };
}
