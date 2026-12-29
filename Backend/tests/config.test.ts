import { describe, expect, it } from 'vitest';
import { ConfigError, parseConfig } from '../src/config.ts';

const valid = {
  NODE_ENV: 'development',
  DATABASE_URL: 'postgres://pod:local-dev-password@127.0.0.1:5433/pod',
  CORS_ORIGINS: 'http://localhost:4200, http://127.0.0.1:4200',
};

function problemsOf(env: Record<string, string | undefined>): readonly string[] {
  try {
    parseConfig(env);
  } catch (error) {
    if (error instanceof ConfigError) return error.problems;
    throw error;
  }
  return [];
}

describe('parseConfig', () => {
  it('accepts a complete development environment and applies defaults', () => {
    expect(parseConfig(valid)).toEqual({
      env: 'development',
      host: '127.0.0.1',
      port: 4000,
      databaseUrl: valid.DATABASE_URL,
      corsOrigins: ['http://localhost:4200', 'http://127.0.0.1:4200'],
      trustProxy: 0,
      sessionTtlDays: 30,
      apiRateLimit: 300,
      authRateLimit: 20,
      weatherApiUrl: 'https://api.open-meteo.com/v1/forecast',
      originSecret: null,
    });
  });

  it('takes the sizes of the rate limits, which must be whole numbers of at least one', () => {
    const config = parseConfig({ ...valid, API_RATE_LIMIT: '5000', AUTH_RATE_LIMIT: '500' });
    expect(config.apiRateLimit).toBe(5000);
    expect(config.authRateLimit).toBe(500);
    expect(problemsOf({ ...valid, API_RATE_LIMIT: '0' })).toHaveLength(1);
    expect(problemsOf({ ...valid, API_RATE_LIMIT: 'many' })).toHaveLength(1);
  });

  it('takes the secret of the edge, which must be long and not a placeholder', () => {
    const secret = 'a-synthetic-edge-secret-of-forty-characters';
    expect(parseConfig({ ...valid, ORIGIN_SECRET: secret }).originSecret).toBe(secret);
    // An empty value is "not behind the edge", as in .env.example.
    expect(parseConfig({ ...valid, ORIGIN_SECRET: '' }).originSecret).toBeNull();
    expect(parseConfig({ ...valid, ORIGIN_SECRET: '  ' }).originSecret).toBeNull();
    expect(problemsOf({ ...valid, ORIGIN_SECRET: 'too-short' })).toEqual([
      'ORIGIN_SECRET: must be at least 32 characters',
    ]);
    expect(problemsOf({ ...valid, ORIGIN_SECRET: 'CHANGE_ME' })).toEqual([
      'ORIGIN_SECRET: uses a placeholder value',
    ]);
    expect(problemsOf({ ...valid, ORIGIN_SECRET: 'too-short' }).join(' ')).not.toContain(
      'too-short',
    );
  });

  it('takes another weather source, which must be a web address and use https in production', () => {
    const local = 'http://127.0.0.1:9000/forecast';
    expect(parseConfig({ ...valid, WEATHER_API_URL: local }).weatherApiUrl).toBe(local);
    expect(problemsOf({ ...valid, WEATHER_API_URL: 'ftp://weather.example/forecast' })).toEqual([
      expect.stringMatching(/^WEATHER_API_URL:/),
    ]);
    expect(
      problemsOf({
        NODE_ENV: 'production',
        DATABASE_URL: 'postgres://pod:a-long-production-password@db/pod',
        CORS_ORIGINS: 'https://pod.example',
        WEATHER_API_URL: local,
      }),
    ).toEqual(['WEATHER_API_URL: must use https in production']);
  });

  it('fails fast when a required variable is missing', () => {
    expect(problemsOf({ ...valid, DATABASE_URL: undefined })).toEqual([
      expect.stringMatching(/^DATABASE_URL:/),
    ]);
    expect(problemsOf({ ...valid, CORS_ORIGINS: undefined })).toEqual([
      expect.stringMatching(/^CORS_ORIGINS:/),
    ]);
  });

  it('rejects a non-PostgreSQL URL and a database URL without a password', () => {
    expect(problemsOf({ ...valid, DATABASE_URL: 'mysql://pod:x@localhost/pod' })).toHaveLength(1);
    expect(problemsOf({ ...valid, DATABASE_URL: 'postgres://pod@localhost/pod' })).toEqual([
      'DATABASE_URL: must include a password',
    ]);
  });

  it('rejects placeholder passwords in every environment', () => {
    expect(
      problemsOf({ ...valid, DATABASE_URL: 'postgres://pod:CHANGE_ME@localhost/pod' }),
    ).toEqual(['DATABASE_URL: uses a placeholder password']);
  });

  it('requires a long password and https origins in production', () => {
    const problems = problemsOf({
      NODE_ENV: 'production',
      DATABASE_URL: 'postgres://pod:short-pass@db/pod',
      CORS_ORIGINS: 'http://pod.example',
    });
    expect(problems).toEqual([
      'DATABASE_URL: password must be at least 16 characters in production',
      'CORS_ORIGINS: "http://pod.example" must use https in production',
    ]);
  });

  it('rejects a wildcard or a path in CORS origins', () => {
    expect(problemsOf({ ...valid, CORS_ORIGINS: '*' })).toEqual([
      'CORS_ORIGINS: must list explicit origins, not *',
    ]);
    expect(problemsOf({ ...valid, CORS_ORIGINS: 'http://localhost:4200/app' })).toHaveLength(1);
  });

  it('never puts a secret value in its messages', () => {
    const secret = 'short-secret';
    const problems = problemsOf({
      NODE_ENV: 'production',
      DATABASE_URL: `postgres://pod:${secret}@db/pod`,
      CORS_ORIGINS: 'https://pod.example',
    });
    expect(problems.join(' ')).not.toContain(secret);
  });
});
