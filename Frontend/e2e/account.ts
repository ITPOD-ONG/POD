import { join } from 'node:path';

// The synthetic learner every browser test except auth.spec.ts runs as. Not a person: the address is in the reserved
// .test domain and the password protects nothing.

export const E2E_ACCOUNT = {
  // The map calls a learner by the account's first name until they choose one; the map's reference snapshots were
  // captured with the prototype's "Bence".
  firstName: 'Bence',
  lastName: 'Teszt',
  email: 'e2e-learner@pod.test',
  // Passes the rules of a new password: 8 characters or more, an uppercase letter, a special character.
  password: 'Synthetic-e2e-password1',
  locale: 'hu',
} as const;

/** The account as the session check answers it. */
export const E2E_USER = {
  id: 'e2e-learner',
  firstName: E2E_ACCOUNT.firstName,
  lastName: E2E_ACCOUNT.lastName,
  email: E2E_ACCOUNT.email,
  phone: null,
  locale: E2E_ACCOUNT.locale,
} as const;

/**
 * What the synthetic learner's account has saved for the map: the prototype's starting state (three lessons done,
 * the fourth current, 340 XP, a four-day bridge, the default character), which the map's reference snapshots and
 * flow tests were captured from. A new account has saved nothing and starts from nothing (auth.spec.ts).
 */
export const E2E_MAP_SAVE = {
  v: 1,
  progress: {
    status: {
      l1: 'done',
      l2: 'done',
      l3: 'done',
      l4: 'current',
      l5: 'locked',
      l6: 'locked',
      p1: 'locked',
      l7: 'locked',
      l8: 'locked',
    },
    xp: 340,
    today: 0,
    goal: 30,
    streak: 4,
    week: [1, 1, 1, 1, 0, 0, 0],
    todayIdx: 4,
    tier: null,
  },
  podiSeen: null,
  found: [],
  owned: [],
  // The default character (features/map/art/avatar.ts DEFAULT), backpack included.
  avatar: {
    skin: 2,
    hair: 'short',
    hairC: 1,
    top: 'hoodie',
    topC: 0,
    bottom: 'trousers',
    bottomC: 0,
    hat: 'none',
    eyes: 'none',
    extra: 'backpack',
  },
  name: 'Bence',
  age: 'teen',
  job: 'none',
  outfit: 'none',
} as const;

/** The signed-in browser state (the session cookie) that auth.setup.ts saves. Not committed. */
export const STORAGE_STATE = join(__dirname, '.auth', 'learner.json');
