import { z } from 'zod';

// The only module that reads process.env. Everything else receives an AppConfig.

const PLACEHOLDER_SECRETS = new Set(['change_me', 'changeme', 'password', 'postgres', 'secret']);
const MIN_PRODUCTION_PASSWORD_LENGTH = 16;
const MIN_ORIGIN_SECRET_LENGTH = 32;
/** The weather source of the map's live weather (D-044): Open-Meteo's forecast API, which needs no key. */
export const DEFAULT_WEATHER_API_URL = 'https://api.open-meteo.com/v1/forecast';

const EnvSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    HOST: z.string().trim().min(1).default('127.0.0.1'),
    PORT: z.coerce.number().int().min(1).max(65_535).default(4000),
    DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
    CORS_ORIGINS: z
      .string()
      .trim()
      .min(1)
      .transform((value) =>
        value
          .split(',')
          .map((origin) => origin.trim())
          .filter(Boolean),
      ),
    TRUST_PROXY: z.coerce.number().int().min(0).max(10).default(0),
    SESSION_TTL_DAYS: z.coerce.number().int().min(1).max(365).default(30),
    API_RATE_LIMIT: z.coerce.number().int().min(1).max(100_000).default(300),
    AUTH_RATE_LIMIT: z.coerce.number().int().min(1).max(100_000).default(20),
    WEATHER_API_URL: z.url({ protocol: /^https?$/ }).default(DEFAULT_WEATHER_API_URL),
    // Set only where the API runs behind the edge (Edge/): an empty value means the API is reached directly.
    ORIGIN_SECRET: z
      .string()
      .trim()
      .optional()
      .transform((value) => (value === undefined || value === '' ? null : value)),
  })
  .superRefine((env, context) => {
    const issue = (path: string, message: string) => {
      context.addIssue({ code: 'custom', path: [path], message });
    };

    const password = decodeURIComponent(new URL(env.DATABASE_URL).password);
    if (!password) issue('DATABASE_URL', 'must include a password');
    else if (PLACEHOLDER_SECRETS.has(password.toLowerCase()))
      issue('DATABASE_URL', 'uses a placeholder password');
    else if (env.NODE_ENV === 'production' && password.length < MIN_PRODUCTION_PASSWORD_LENGTH)
      issue(
        'DATABASE_URL',
        `password must be at least ${MIN_PRODUCTION_PASSWORD_LENGTH} characters in production`,
      );

    for (const origin of env.CORS_ORIGINS) {
      if (origin === '*') {
        issue('CORS_ORIGINS', 'must list explicit origins, not *');
        continue;
      }
      let url: URL;
      try {
        url = new URL(origin);
      } catch {
        issue('CORS_ORIGINS', `"${origin}" is not a valid origin`);
        continue;
      }
      if (url.origin !== origin)
        issue('CORS_ORIGINS', `"${origin}" must be a bare origin without a path`);
      else if (env.NODE_ENV === 'production' && url.protocol !== 'https:')
        issue('CORS_ORIGINS', `"${origin}" must use https in production`);
    }

    if (env.NODE_ENV === 'production' && new URL(env.WEATHER_API_URL).protocol !== 'https:')
      issue('WEATHER_API_URL', 'must use https in production');

    if (env.ORIGIN_SECRET !== null) {
      if (PLACEHOLDER_SECRETS.has(env.ORIGIN_SECRET.toLowerCase()))
        issue('ORIGIN_SECRET', 'uses a placeholder value');
      else if (env.ORIGIN_SECRET.length < MIN_ORIGIN_SECRET_LENGTH)
        issue('ORIGIN_SECRET', `must be at least ${MIN_ORIGIN_SECRET_LENGTH} characters`);
    }
  });

export type AppConfig = Readonly<{
  env: 'development' | 'test' | 'production';
  host: string;
  port: number;
  databaseUrl: string;
  corsOrigins: readonly string[];
  trustProxy: number;
  /** How long a session lasts after its last use. */
  sessionTtlDays: number;
  /** Requests of any kind allowed per client IP in 15 minutes. */
  apiRateLimit: number;
  /** Registrations and sign-ins allowed per client IP in 15 minutes. */
  authRateLimit: number;
  /** Where the real weather is read from (the forecast endpoint of the weather source). */
  weatherApiUrl: string;
  /**
   * The secret the edge sends with every request it passes on (D-053). When it is set, the API answers nothing else
   * but its health check; null where the API is reached directly (development, tests).
   */
  originSecret: string | null;
}>;

export class ConfigError extends Error {
  readonly problems: readonly string[];

  constructor(problems: readonly string[]) {
    super(`Invalid configuration:\n  - ${problems.join('\n  - ')}`);
    this.name = 'ConfigError';
    this.problems = problems;
  }
}

/** Validates an environment record. Pure, so tests can pass their own values. */
export function parseConfig(env: Readonly<Record<string, string | undefined>>): AppConfig {
  const result = EnvSchema.safeParse(env);
  if (!result.success) {
    // Messages name the variable and the rule, never the value, so secrets are not logged.
    throw new ConfigError(
      result.error.issues.map(
        (issue) => `${issue.path.join('.') || 'environment'}: ${issue.message}`,
      ),
    );
  }
  const value = result.data;
  return Object.freeze({
    env: value.NODE_ENV,
    host: value.HOST,
    port: value.PORT,
    databaseUrl: value.DATABASE_URL,
    corsOrigins: Object.freeze([...value.CORS_ORIGINS]),
    trustProxy: value.TRUST_PROXY,
    sessionTtlDays: value.SESSION_TTL_DAYS,
    apiRateLimit: value.API_RATE_LIMIT,
    authRateLimit: value.AUTH_RATE_LIMIT,
    weatherApiUrl: value.WEATHER_API_URL,
    originSecret: value.ORIGIN_SECRET,
  });
}

/** Reads and validates the process environment; throws ConfigError at startup when it is unsafe. */
export function readConfig(): AppConfig {
  return parseConfig(process.env);
}
