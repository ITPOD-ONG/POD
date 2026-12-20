import { expect, test as setup } from '@playwright/test';
import { E2E_ACCOUNT, STORAGE_STATE } from './account';

// Runs once before the browser tests: signs the synthetic learner in (registering it the first time) and saves the
// session cookie, which every test then starts with. One sign-in per run keeps the run inside the API's strict limit
// on sign-in attempts.
setup('signs in the synthetic learner', async ({ request }) => {
  let response = await request.post('/api/v1/auth/register', { data: E2E_ACCOUNT });
  if (response.status() === 409) {
    const { email, password } = E2E_ACCOUNT;
    response = await request.post('/api/v1/auth/login', { data: { email, password } });
  }
  expect(response.ok(), `sign-in answered ${String(response.status())}`).toBe(true);
  await request.storageState({ path: STORAGE_STATE });
});
