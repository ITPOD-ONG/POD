import { TestBed } from '@angular/core/testing';
import type { AccountLocale } from '../../../../core/domain/locale';
import { OppsTabComponent } from './opps-tab.component';

describe('OppsTabComponent', () => {
  it.each<[AccountLocale, string, string, string, string]>([
    [
      'ro',
      'Tabăra bilingvă de iarnă',
      'Întâlniri cu echipa POD',
      'Mai multe activități și oportunități',
      'În curând',
    ],
    [
      'hu',
      'Kétnyelvű téli tábor',
      'Találkozók a POD csapatával',
      'Még több program és lehetőség',
      'Hamarosan',
    ],
    [
      'en',
      'Bilingual winter camp',
      'Meetings with the POD team',
      'More activities and opportunities',
      'Coming soon',
    ],
  ])(
    'shows every opportunity in the interface language (%s)',
    async (lang, camp, meetings, more, soon) => {
      const fixture = TestBed.createComponent(OppsTabComponent);
      fixture.componentRef.setInput('lang', lang);
      fixture.componentRef.setInput('podiStage', 3);
      await fixture.whenStable();
      const panels = [
        ...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('.panel'),
      ];

      expect(panels.map((p) => p.querySelector('h1, h2')?.textContent)).toEqual([
        camp,
        meetings,
        more,
      ]);
      expect(panels[0]?.querySelector('.panel-kicker')?.textContent).toBe('2027');
      // The meetings have no details yet: the title and "coming soon" only.
      expect(panels[1]?.textContent).toBe(meetings + soon);
      expect(panels[2]?.querySelector('.badge')?.textContent).toBe(soon);
    },
  );
});
