import { TestBed } from '@angular/core/testing';
import { AccountPanelComponent, type AccountAction } from './account-panel.component';
import { accountCopy, matchesPhrase, type AccountCopy } from './account.i18n';

const hu = accountCopy.hu;
const ro = accountCopy.ro;

async function render(lang: 'hu' | 'ro' = 'hu') {
  const fixture = TestBed.createComponent(AccountPanelComponent);
  fixture.componentRef.setInput('lang', lang);
  const events: AccountAction[] = [];
  fixture.componentInstance.logout.subscribe(() => events.push('logout'));
  fixture.componentInstance.deleteAccount.subscribe(() => events.push('delete'));
  const element = fixture.nativeElement as HTMLElement;
  const stable = async () => {
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  };
  await stable();
  const find = (selector: string) => element.querySelector<HTMLElement>(selector);
  return {
    element,
    events,
    stable,
    find,
    dialog: () => find('dialog') as HTMLDialogElement | null,
    confirm: () => find('#account-confirm') as HTMLButtonElement | null,
    async press(selector: string) {
      find(selector)?.click();
      await stable();
    },
    async type(value: string) {
      const input = find('#account-phrase') as HTMLInputElement | null;
      if (!input) throw new Error('no confirmation field');
      input.value = value;
      input.dispatchEvent(new Event('input'));
      await stable();
    },
    async submit() {
      find('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
      await stable();
    },
    async set(name: string, value: unknown) {
      fixture.componentRef.setInput(name, value);
      await stable();
    },
  };
}

describe('AccountPanelComponent', () => {
  it('shows Log out and Delete account, and no dialog until one is asked for', async () => {
    const panel = await render();
    expect(panel.find('h2')?.textContent).toBe(hu.title);
    expect(panel.find('#account-logout')?.textContent.trim()).toBe(hu.logout);
    expect(panel.find('#account-delete')?.textContent.trim()).toBe(hu.deleteAccount);
    expect(panel.dialog()).toBeNull();
  });

  it('asks before signing out, and signs out only when it is confirmed', async () => {
    const panel = await render();
    await panel.press('#account-logout');
    const dialog = panel.dialog();
    expect(dialog?.hasAttribute('open')).toBe(true);
    expect(panel.find('#account-dialog-title')?.textContent).toBe(hu.logoutTitle);
    expect(dialog?.getAttribute('aria-labelledby')).toBe('account-dialog-title');
    expect(panel.find('#account-dialog-body')?.textContent).toBe(hu.logoutBody);
    expect(panel.events).toEqual([]);

    await panel.press('#account-cancel');
    expect(panel.dialog()).toBeNull();
    expect(panel.events).toEqual([]);

    await panel.press('#account-logout');
    await panel.submit();
    expect(panel.events).toEqual(['logout']);
  });

  it('shows the action under way and cannot be dismissed or sent twice meanwhile', async () => {
    const panel = await render();
    await panel.press('#account-logout');
    await panel.set('busy', 'logout');
    expect(panel.confirm()?.textContent.trim()).toBe(hu.logoutBusy);
    expect(panel.confirm()?.getAttribute('aria-busy')).toBe('true');
    expect(panel.find('.account-spinner')).not.toBeNull();
    expect((panel.find('#account-cancel') as HTMLButtonElement | null)?.disabled).toBe(true);
    await panel.submit();
    expect(panel.events).toEqual([]);
    // Escape does not close it either.
    const cancel = new Event('cancel', { cancelable: true });
    panel.dialog()?.dispatchEvent(cancel);
    await panel.stable();
    expect(cancel.defaultPrevented).toBe(true);
    expect(panel.dialog()).not.toBeNull();
  });

  it('deletes the account only after its sentence was typed', async () => {
    const panel = await render();
    await panel.press('#account-delete');
    expect(panel.find('#account-dialog-title')?.textContent).toBe(hu.deleteTitle);
    expect(panel.find('#account-phrase-text')?.textContent).toBe(hu.deletePhrase);
    expect(panel.find('label[for="account-phrase"]')?.textContent).toBe(hu.deleteInstruction);
    expect(panel.confirm()?.disabled).toBe(true);

    // Sending the form by pressing Enter does nothing either.
    await panel.submit();
    expect(panel.events).toEqual([]);

    await panel.type('véglegesen törölni');
    expect(panel.confirm()?.disabled).toBe(true);
    // Not told off while still typing; told once the field is left.
    expect(panel.find('#account-phrase-error')?.textContent.trim()).toBe('');
    panel.find('#account-phrase')?.dispatchEvent(new Event('blur'));
    await panel.stable();
    expect(panel.find('#account-phrase-error')?.textContent.trim()).toBe(hu.deleteMismatch);
    expect(panel.find('#account-phrase')?.getAttribute('aria-invalid')).toBe('true');

    await panel.type(hu.deletePhrase);
    expect(panel.find('#account-phrase-error')?.textContent.trim()).toBe('');
    expect(panel.confirm()?.disabled).toBe(false);
    await panel.submit();
    expect(panel.events).toEqual(['delete']);
  });

  it('starts with an empty field each time the delete dialog opens', async () => {
    const panel = await render();
    await panel.press('#account-delete');
    await panel.type(hu.deletePhrase);
    await panel.press('#account-cancel');
    await panel.press('#account-delete');
    expect((panel.find('#account-phrase') as HTMLInputElement | null)?.value).toBe('');
    expect(panel.confirm()?.disabled).toBe(true);
  });

  it('says so when the account could not be deleted', async () => {
    const panel = await render();
    await panel.press('#account-delete');
    await panel.type(hu.deletePhrase);
    await panel.set('deleteFailed', true);
    expect(panel.find('[role="alert"]')?.textContent.trim()).toBe(hu.deleteFailed);
    // The sentence is still there, so it can be tried again.
    expect(panel.confirm()?.disabled).toBe(false);
  });

  it('asks in Romanian for the Romanian sentence', async () => {
    const panel = await render('ro');
    expect(panel.find('#account-logout')?.textContent.trim()).toBe(ro.logout);
    await panel.press('#account-delete');
    expect(panel.find('#account-phrase-text')?.textContent).toBe(ro.deletePhrase);
    await panel.type(hu.deletePhrase);
    expect(panel.confirm()?.disabled).toBe(true);
    await panel.type('Vreau sa imi sterg definitiv contul.');
    expect(panel.confirm()?.disabled).toBe(false);
  });
});

describe('the confirmation sentence', () => {
  it('does not count capitals, accents, extra spaces or a final full stop', () => {
    expect(matchesPhrase('  VÉGLEGESEN   törölni szeretnem a fiokomat. ', hu.deletePhrase)).toBe(
      true,
    );
    expect(matchesPhrase('vreau să îmi șterg definitiv contul', ro.deletePhrase)).toBe(true);
  });

  it('needs the whole sentence', () => {
    expect(matchesPhrase('', hu.deletePhrase)).toBe(false);
    expect(matchesPhrase('törölni szeretném a fiókomat', hu.deletePhrase)).toBe(false);
    expect(matchesPhrase(`${ro.deletePhrase} acum`, ro.deletePhrase)).toBe(false);
  });

  it('has every text in both languages, in the right letters', () => {
    const keys = (copy: AccountCopy) => Object.keys(copy).sort();
    expect(keys(accountCopy.ro)).toEqual(keys(accountCopy.hu));
    expect(Object.values(accountCopy.ro).join(' ')).not.toMatch(/[şţŞŢ]/);
    for (const copy of [hu, ro])
      for (const text of Object.values(copy)) expect(text.trim()).not.toBe('');
  });
});
