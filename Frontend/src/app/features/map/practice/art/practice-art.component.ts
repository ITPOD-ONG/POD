import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { ProductId, SyllablePicture } from '../../../../core/domain/practice/types';

/** Every drawing of Practice: the products, the pictured words, the map's props and the nine game vignettes. */
export type PracticeArtName =
  | ProductId
  | SyllablePicture
  | 'tree'
  | 'flag'
  | 'threads'
  | 'basket'
  | 'train'
  | 'palette'
  | 'radio'
  | 'letter'
  | 'pencil';

/**
 * Practice's own pictures (Phase 9, D-044): original flat drawings in the POD palette, made for this feature and
 * drawn by the template itself (docs/PRACTICE.md, "Artwork"). Always decorative: whatever shows one names it in text.
 */
@Component({
  selector: 'pod-practice-art',
  template: `
    <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      @switch (name()) {
        @case ('apple') {
          <path
            fill="#E5483B"
            d="M32 20c-8-6-20-1-20 12 0 12 8 22 14 22 3 0 4-2 6-2s3 2 6 2c6 0 14-10 14-22 0-13-12-18-20-12Z"
          />
          <path
            fill="none"
            stroke="#8A5A2B"
            stroke-width="3"
            stroke-linecap="round"
            d="M32 20c0-5 2-8 5-10"
          />
          <path fill="#72C24F" d="M37 12c4-4 9-3 11-1-2 4-7 5-11 1Z" />
        }
        @case ('pear') {
          <path
            fill="#B9D24A"
            d="M32 12c-5 0-7 5-7 10 0 5-9 9-9 20 0 8 7 13 16 13s16-5 16-13c0-11-9-15-9-20 0-5-2-10-7-10Z"
          />
          <path
            fill="none"
            stroke="#8A5A2B"
            stroke-width="3"
            stroke-linecap="round"
            d="M32 13c0-3 1-5 3-7"
          />
        }
        @case ('plum') {
          <ellipse cx="32" cy="37" rx="17" ry="19" fill="#7A4FB5" />
          <path
            fill="none"
            stroke="#5B3690"
            stroke-width="2.5"
            stroke-linecap="round"
            d="M31 20c3 9 2 24-1 34"
          />
          <path
            fill="none"
            stroke="#8A5A2B"
            stroke-width="3"
            stroke-linecap="round"
            d="M32 18c0-4 1-6 3-8"
          />
          <path fill="#72C24F" d="M35 11c4-3 8-2 10 0-2 3-6 4-10 0Z" />
        }
        @case ('lemon') {
          <path
            fill="#FFC83D"
            d="M9 33c2-12 12-20 24-19 6 0 10-4 14-2 3 2 0 6 2 11 4 11-5 24-19 26-7 1-10 4-14 2-3-2 0-5-2-9-1-3-6-4-5-9Z"
          />
          <path
            fill="none"
            stroke="#FFF8EA"
            stroke-width="3"
            stroke-linecap="round"
            d="M20 30c3-5 8-8 13-8"
          />
        }
        @case ('carrot') {
          <path fill="#FF8421" d="M35 19l11 12-31 25c-4 3-8-1-5-5Z" />
          <path
            fill="#72C24F"
            d="M38 22c-2-8 1-13 5-16 2 5 1 11-2 16ZM43 27c3-8 9-11 15-10-2 6-8 10-15 10Z"
          />
          <path
            fill="none"
            stroke="#C45F10"
            stroke-width="2.5"
            stroke-linecap="round"
            d="M30 31l5 4M23 39l5 4"
          />
        }
        @case ('tomato') {
          <circle cx="32" cy="37" r="19" fill="#E5483B" />
          <path fill="#3E9B4F" d="M32 21l-9-4 5 7-8 3 9 1 3 6 3-6 9-1-8-3 5-7Z" />
        }
        @case ('bread') {
          <path
            fill="#C98B4A"
            d="M8 38c0-12 12-18 24-18s24 6 24 18c0 8-4 10-8 10H16c-4 0-8-2-8-10Z"
          />
          <path
            fill="none"
            stroke="#8A5A2B"
            stroke-width="3"
            stroke-linecap="round"
            d="M22 27l4 9M32 25l4 9M42 27l4 9"
          />
        }
        @case ('milk') {
          <path
            fill="#FFF8EA"
            stroke="#1E2A3B"
            stroke-width="2.5"
            stroke-linejoin="round"
            d="M20 22l6-10h12l6 10v34H20Z"
          />
          <path fill="#23A091" d="M21 34h22v12H21Z" />
          <path stroke="#1E2A3B" stroke-width="2.5" d="M20 22h24" />
        }
        @case ('cat') {
          <path fill="#F2A541" d="M14 12l10 9c5-2 11-2 16 0l10-9v22c0 12-8 20-18 20S14 46 14 34Z" />
          <circle cx="25" cy="34" r="3" fill="#1E2A3B" />
          <circle cx="39" cy="34" r="3" fill="#1E2A3B" />
          <path fill="#F27E62" d="M29 41h6l-3 4Z" />
        }
        @case ('car') {
          <path fill="#127370" d="M6 38l8-4 6-12h20l8 12 10 3v9H6Z" />
          <path fill="#FFF8EA" d="M23 26h8v8H19ZM35 26h4l5 8h-9Z" />
          <circle cx="20" cy="47" r="6" fill="#1E2A3B" />
          <circle cx="46" cy="47" r="6" fill="#1E2A3B" />
        }
        @case ('door') {
          <rect x="18" y="8" width="28" height="48" rx="2" fill="#C98B4A" />
          <path
            fill="none"
            stroke="#8A5A2B"
            stroke-width="2.5"
            d="M23 14h18v14H23ZM23 35h18v15H23Z"
          />
          <circle cx="41" cy="31.5" r="2.5" fill="#FFC83D" />
        }
        @case ('banana') {
          <path
            fill="#FFC83D"
            d="M11 19c2 18 16 31 35 31 4 0 8-2 8-5-14 2-28-6-34-24-1-3-3-5-5-5s-4 1-4 3Z"
          />
          <path fill="#8A5A2B" d="M11 14l6-1 1 5-6 2Z" />
        }
        @case ('phone') {
          <rect x="20" y="6" width="24" height="52" rx="5" fill="#1E2A3B" />
          <rect x="23" y="12" width="18" height="36" rx="1" fill="#23A091" />
          <circle cx="32" cy="53" r="2.5" fill="#FFF8EA" />
        }
        @case ('flower') {
          <path
            fill="none"
            stroke="#3E9B4F"
            stroke-width="4"
            stroke-linecap="round"
            d="M32 36v22M32 52c-6 0-10-3-12-8"
          />
          <g fill="#F27E62">
            <circle cx="32" cy="12" r="8" />
            <circle cx="44" cy="21" r="8" />
            <circle cx="40" cy="34" r="8" />
            <circle cx="24" cy="34" r="8" />
            <circle cx="20" cy="21" r="8" />
          </g>
          <circle cx="32" cy="24" r="7" fill="#FFC83D" />
        }
        @case ('plane') {
          <path fill="#127370" d="M30 28L19 11h7l16 14Z" />
          <path
            fill="#23A091"
            d="M4 34l40-10c8-2 16 0 16 5s-6 7-14 8l-12 2-10 13h-7l5-12-9 1-5 5H4l3-9Z"
          />
        }
        @case ('window') {
          <rect x="10" y="10" width="44" height="44" rx="3" fill="#8A5A2B" />
          <path
            fill="#BFE6F2"
            d="M15 15h15v15H15ZM34 15h15v15H34ZM15 34h15v15H15ZM34 34h15v15H34Z"
          />
        }
        @case ('school') {
          <path fill="none" stroke="#1E2A3B" stroke-width="2.5" d="M32 15V5" />
          <path fill="#FFC83D" d="M32 5h10l-3 3 3 3H32Z" />
          <path
            fill="#FFF8EA"
            stroke="#1E2A3B"
            stroke-width="2.5"
            stroke-linejoin="round"
            d="M10 30h44v26H10Z"
          />
          <path
            fill="#F27E62"
            stroke="#1E2A3B"
            stroke-width="2.5"
            stroke-linejoin="round"
            d="M6 30l26-15 26 15Z"
          />
          <path fill="#127370" d="M27 42h10v14H27Z" />
          <path fill="#23A091" d="M14 36h8v8h-8ZM42 36h8v8h-8Z" />
        }
        @case ('frog') {
          <ellipse cx="32" cy="40" rx="22" ry="15" fill="#72C24F" />
          <circle cx="21" cy="24" r="8" fill="#72C24F" />
          <circle cx="43" cy="24" r="8" fill="#72C24F" />
          <circle cx="21" cy="24" r="4" fill="#FFF8EA" />
          <circle cx="43" cy="24" r="4" fill="#FFF8EA" />
          <circle cx="21" cy="24" r="2" fill="#1E2A3B" />
          <circle cx="43" cy="24" r="2" fill="#1E2A3B" />
          <path
            fill="none"
            stroke="#1E2A3B"
            stroke-width="2.5"
            stroke-linecap="round"
            d="M22 42c6 5 14 5 20 0"
          />
        }
        @case ('tree') {
          <path fill="#8A5A2B" d="M28 40h8v18h-8Z" />
          <path fill="#3E9B4F" d="M32 6l16 22h-8l12 16H12l12-16h-8Z" />
        }
        @case ('flag') {
          <path fill="none" stroke="#1E2A3B" stroke-width="4" stroke-linecap="round" d="M20 8v50" />
          <path fill="#FFC83D" d="M22 10h26l-7 9 7 9H22Z" />
        }
        @case ('threads') {
          <rect x="6" y="10" width="24" height="16" rx="5" fill="#23A091" />
          <rect x="34" y="38" width="24" height="16" rx="5" fill="#FFC83D" />
          <path
            fill="none"
            stroke="#1E2A3B"
            stroke-width="3"
            stroke-linecap="round"
            d="M18 26c0 16 28 0 28 12"
          />
        }
        @case ('basket') {
          <path
            fill="none"
            stroke="#8A5A2B"
            stroke-width="4"
            stroke-linecap="round"
            d="M18 30c0-18 28-18 28 0"
          />
          <path fill="#C98B4A" d="M8 28h48l-6 26H14Z" />
          <path
            fill="none"
            stroke="#8A5A2B"
            stroke-width="2.5"
            d="M22 30l3 22M32 30v22M42 30l-3 22"
          />
        }
        @case ('train') {
          <rect x="6" y="24" width="22" height="20" rx="3" fill="#127370" />
          <rect x="34" y="24" width="24" height="20" rx="3" fill="#FFC83D" />
          <rect x="11" y="29" width="8" height="7" rx="1" fill="#FFF8EA" />
          <path stroke="#1E2A3B" stroke-width="3" d="M28 38h6" />
          <g fill="#1E2A3B">
            <circle cx="13" cy="48" r="5" />
            <circle cx="23" cy="48" r="5" />
            <circle cx="41" cy="48" r="5" />
            <circle cx="52" cy="48" r="5" />
          </g>
        }
        @case ('palette') {
          <path
            fill="#C98B4A"
            d="M32 8C17 8 6 19 6 32s10 24 24 24c5 0 6-3 5-6-2-5 2-8 7-8h6c6 0 10-5 10-12C58 17 47 8 32 8Z"
          />
          <circle cx="20" cy="26" r="5" fill="#FFCA28" />
          <circle cx="33" cy="19" r="5" fill="#3783E7" />
          <circle cx="46" cy="27" r="5" fill="#EA3E58" />
          <circle cx="19" cy="40" r="5" fill="#25A969" />
        }
        @case ('radio') {
          <path stroke="#1E2A3B" stroke-width="3" stroke-linecap="round" d="M16 22L44 8" />
          <rect x="8" y="22" width="48" height="32" rx="6" fill="#127370" />
          <circle cx="24" cy="38" r="9" fill="#FFF8EA" />
          <circle cx="24" cy="38" r="3.5" fill="#1E2A3B" />
          <path
            stroke="#FFC83D"
            stroke-width="3.5"
            stroke-linecap="round"
            d="M40 32h10M40 39h10M40 46h6"
          />
        }
        @case ('letter') {
          <rect
            x="8"
            y="16"
            width="48"
            height="34"
            rx="4"
            fill="#FFF8EA"
            stroke="#1E2A3B"
            stroke-width="2.5"
          />
          <path
            fill="none"
            stroke="#1E2A3B"
            stroke-width="2.5"
            stroke-linejoin="round"
            d="M8 20l24 17 24-17"
          />
          <circle cx="49" cy="17" r="7" fill="#F27E62" />
        }
        @case ('pencil') {
          <path fill="#FFC83D" d="M44 8l12 12-30 30-12-12Z" />
          <path fill="#FFF8EA" d="M14 38l12 12-16 5Z" />
          <path fill="#1E2A3B" d="M10 55l2-6 4 4Z" />
          <path fill="#F27E62" d="M44 8l4-4c2-2 5-2 7 0l5 5c2 2 2 5 0 7l-4 4Z" />
        }
      }
    </svg>
  `,
  styles: `
    :host {
      display: block;
      line-height: 0;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PracticeArtComponent {
  readonly name = input.required<PracticeArtName>();
}
