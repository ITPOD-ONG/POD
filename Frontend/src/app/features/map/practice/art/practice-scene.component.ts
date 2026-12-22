import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { PracticeGameId } from '../../../../core/domain/practice/types';

/**
 * The nine places of Practice (Phase 9, D-042): one small picture-book scene per game, shown on its card in the hub
 * and above its summary. Original flat drawings in the POD palette, two tones and no outlines, drawn by the template
 * itself like the rest of Practice's art (docs/PRACTICE.md, "Artwork"). Decorative: the card names the game in text.
 */
@Component({
  selector: 'pod-practice-scene',
  template: `
    <svg
      viewBox="0 0 160 96"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      @switch (game()) {
        @case ('pisica') {
          <path fill="#FDEBD0" d="M0 0h160v96H0Z" />
          <path fill="#EBC9A2" d="M0 68h160v28H0Z" />
          <path fill="#DDB486" d="M0 68h160v4H0Z" />
          <rect x="14" y="10" width="40" height="36" rx="4" fill="#C98B4A" />
          <path fill="#BFE6F2" d="M18 14h14v28H18ZM36 14h14v28H36Z" />
          <path fill="#FFF8EA" d="M21 30c4-6 8-6 11 0ZM38 26c4-7 9-7 12 0Z" />
          <ellipse cx="96" cy="84" rx="46" ry="8" fill="#F27E62" opacity=".55" />
          <path fill="#8A5A2B" d="M72 52h6v30h-6ZM118 52h6v30h-6Z" />
          <rect x="64" y="44" width="68" height="10" rx="4" fill="#C98B4A" />
          <path fill="#B37A3C" d="M64 50h68v4H64Z" />
          <path
            fill="none"
            stroke="#D98A2B"
            stroke-width="4"
            stroke-linecap="round"
            d="M112 40c8 0 9-10 3-13"
          />
          <ellipse cx="98" cy="36" rx="15" ry="9" fill="#F2A541" />
          <path fill="#F2A541" d="M80 22l1-11 8 6h3l8-6 1 11a10.500 10.500 0 1 1-21 0Z" />
          <circle cx="86.500" cy="24" r="1.800" fill="#1E2A3B" />
          <circle cx="94.500" cy="24" r="1.800" fill="#1E2A3B" />
          <path fill="#F27E62" d="M89 28h3l-1.500 2Z" />
          <path
            fill="#3E9B4F"
            d="M140 62c-6-10-2-18 2-22 4 6 4 14 0 22ZM142 62c2-9 8-12 13-12-1 7-6 11-13 12Z"
          />
          <path fill="#D9573F" d="M134 62h16l-3 16h-10Z" />
        }
        @case ('fire') {
          <path fill="#FBE6EE" d="M0 0h160v96H0Z" />
          <path fill="#F6D3E0" d="M0 78c40-10 100-10 160 0v18H0Z" />
          <g fill="none" stroke-width="4" stroke-linecap="round">
            <path stroke="#C2557E" d="M44 20c36 0 36 56 72 56" />
            <path stroke="#23A091" d="M44 48c36 0 36-28 72-28" />
            <path stroke="#F2A92A" d="M44 76c36 0 36-28 72-28" />
          </g>
          <g fill="#FFF8EA">
            <rect x="8" y="10" width="38" height="20" rx="8" />
            <rect x="8" y="38" width="38" height="20" rx="8" />
            <rect x="8" y="66" width="38" height="20" rx="8" />
            <rect x="114" y="10" width="38" height="20" rx="8" />
            <rect x="114" y="38" width="38" height="20" rx="8" />
            <rect x="114" y="66" width="38" height="20" rx="8" />
          </g>
          <g fill="#E9C4D4">
            <path
              d="M8 24h38v6H8ZM8 52h38v6H8ZM8 80h38v6H8ZM114 24h38v6h-38ZM114 52h38v6h-38ZM114 80h38v6h-38Z"
              opacity=".5"
            />
          </g>
          <circle cx="44" cy="20" r="5" fill="#C2557E" />
          <circle cx="44" cy="48" r="5" fill="#23A091" />
          <circle cx="44" cy="76" r="5" fill="#F2A92A" />
          <circle cx="116" cy="76" r="5" fill="#C2557E" />
          <circle cx="116" cy="20" r="5" fill="#23A091" />
          <circle cx="116" cy="48" r="5" fill="#F2A92A" />
          <g stroke="#1E2A3B" stroke-width="3" stroke-linecap="round" opacity=".55">
            <path d="M16 20h16M16 48h12M16 76h18M124 20h14M124 48h18M124 76h12" />
          </g>
        }
        @case ('traseu') {
          <path fill="#DDF1F4" d="M0 0h160v96H0Z" />
          <circle cx="132" cy="20" r="11" fill="#FFC83D" />
          <path fill="#BFE3A1" d="M0 46c30-16 60-14 86-2s52 8 74-6v58H0Z" />
          <path fill="#9FD07C" d="M0 66c34-12 72-8 100 0s44 4 60-2v32H0Z" />
          <path
            fill="none"
            stroke="#FFF3D2"
            stroke-width="9"
            stroke-linecap="round"
            d="M14 92c10-22 44-8 56-26s38-6 50-28"
          />
          <path
            fill="none"
            stroke="#E2CB9C"
            stroke-width="2.500"
            stroke-linecap="round"
            stroke-dasharray="1 9"
            d="M14 92c10-22 44-8 56-26s38-6 50-28"
          />
          <path
            fill="none"
            stroke="#1E2A3B"
            stroke-width="3"
            stroke-linecap="round"
            d="M121 38V14"
          />
          <path fill="#F27E62" d="M122 15h17l-5 6 5 6h-17Z" />
          <path fill="#8A5A2B" d="M34 60h5v12h-5ZM142 70h5v12h-5ZM90 74h4v10h-4Z" />
          <path
            fill="#3E9B4F"
            d="M36.500 36l11 15h-6l8 11H23l8-11h-6ZM144.500 48l10 14h-5l7 10h-24l7-10h-5Z"
          />
          <path fill="#4FAE5B" d="M92 56l8 11h-4l6 8H82l6-8h-4Z" />
          <path fill="#C8C2B5" d="M56 82c0-5 5-8 10-8s9 3 9 8Z" />
        }
        @case ('piata') {
          <path fill="#FBE3DA" d="M0 0h160v96H0Z" />
          <path fill="#F3CDBF" d="M0 82h160v14H0Z" />
          <path fill="#8A5A2B" d="M18 26h6v60h-6ZM136 26h6v60h-6Z" />
          <path fill="#C98B4A" d="M14 56h132v30H14Z" />
          <path fill="#B37A3C" d="M14 56h132v5H14ZM46 61h3v25h-3ZM80 61h3v25h-3ZM114 61h3v25h-3Z" />
          <path fill="#D9573F" d="M8 8h144l-6 22H14Z" />
          <path fill="#FFF8EA" d="M32 8h20l-2 22H31ZM72 8h20l2 22H74ZM112 8h20l5 22h-21Z" />
          <path
            fill="#D9573F"
            d="M14 30a8.500 8.500 0 0 0 17 0ZM50 30a12 9 0 0 0 24 0ZM94 30a11 9 0 0 0 22 0ZM137 30a4.500 6 0 0 0 9 0Z"
          />
          <path
            fill="#FFF8EA"
            d="M31 30a9.500 9 0 0 0 19 0ZM74 30a10 9 0 0 0 20 0ZM116 30a10.500 9 0 0 0 21 0Z"
          />
          <g fill="#E5483B">
            <circle cx="26" cy="50" r="6" />
            <circle cx="37" cy="49" r="6" />
            <circle cx="31" cy="43" r="6" />
          </g>
          <g fill="#FFC83D">
            <ellipse cx="60" cy="50" rx="7" ry="5.500" />
            <ellipse cx="72" cy="49" rx="7" ry="5.500" />
            <ellipse cx="66" cy="43" rx="7" ry="5.500" />
          </g>
          <g fill="#7A4FB5">
            <ellipse cx="94" cy="50" rx="5.500" ry="6.500" />
            <ellipse cx="104" cy="49" rx="5.500" ry="6.500" />
            <ellipse cx="99" cy="42" rx="5.500" ry="6.500" />
          </g>
          <path fill="#FF8421" d="M122 52l4-14 4 14ZM129 52l4-12 4 12Z" />
          <path fill="#3E9B4F" d="M124 40l2-6 2 6ZM131 42l2-6 2 6Z" />
        }
        @case ('silabe') {
          <path fill="#DDEBFA" d="M0 0h160v96H0Z" />
          <path fill="#C6DDF5" d="M0 58c26-22 50-22 76 0s58 14 84-8v46H0Z" />
          <path fill="#BFE3A1" d="M0 74h160v22H0Z" />
          <path fill="#8A5A2B" d="M0 78h160v4H0Z" />
          <g fill="#6F5230">
            <path
              d="M10 76h4v9h-4ZM34 76h4v9h-4ZM58 76h4v9h-4ZM82 76h4v9h-4ZM106 76h4v9h-4ZM130 76h4v9h-4ZM152 76h4v9h-4Z"
            />
          </g>
          <g fill="#FFF8EA">
            <circle cx="130" cy="18" r="7" />
            <circle cx="141" cy="11" r="9" />
            <circle cx="118" cy="26" r="4.500" />
          </g>
          <path fill="#127370" d="M96 44h20v-9h8v9h12c7 0 12 6 12 14v14H96Z" />
          <path fill="#0F6B63" d="M96 64h52v8H96Z" />
          <rect x="102" y="49" width="13" height="11" rx="2" fill="#FFF8EA" />
          <path fill="#FFC83D" d="M113 30h14v6h-14Z" />
          <rect x="52" y="48" width="38" height="24" rx="4" fill="#FFC83D" />
          <rect x="8" y="48" width="38" height="24" rx="4" fill="#F27E62" />
          <path fill="#F2A92A" d="M52 64h38v8H52Z" />
          <path fill="#DD6449" d="M8 64h38v8H8Z" />
          <path stroke="#1E2A3B" stroke-width="3" stroke-linecap="round" d="M46 66h6M90 66h6" />
          <g stroke="#1E2A3B" stroke-width="3.500" stroke-linecap="round" opacity=".6">
            <path d="M18 57h18M62 57h18" />
          </g>
          <g fill="#1E2A3B">
            <circle cx="18" cy="74" r="5.500" />
            <circle cx="36" cy="74" r="5.500" />
            <circle cx="62" cy="74" r="5.500" />
            <circle cx="80" cy="74" r="5.500" />
            <circle cx="108" cy="74" r="6.500" />
            <circle cx="136" cy="74" r="6.500" />
          </g>
        }
        @case ('culori') {
          <path fill="#EEE3F8" d="M0 0h160v96H0Z" />
          <path fill="#E0D0F0" d="M0 80h160v16H0Z" />
          <path
            fill="none"
            stroke="#8A5A2B"
            stroke-width="5"
            stroke-linecap="round"
            d="M58 14 46 90M102 14l12 76M80 10v78"
          />
          <rect x="48" y="14" width="64" height="50" rx="4" fill="#FFF8EA" />
          <path fill="#C98B4A" d="M44 64h72v6H44Z" />
          <circle cx="68" cy="34" r="11" fill="#FFCA28" />
          <circle cx="86" cy="42" r="11" fill="#3783E7" opacity=".9" />
          <path fill="#25A969" d="M76 31a11 11 0 0 1 2 18 11 11 0 0 1-2-18Z" />
          <path fill="#EA3E58" d="M92 22c5 0 8 3 8 7s-4 5-8 3-5-10 0-10Z" />
          <g>
            <path fill="#FFF8EA" d="M10 66h20v22H10ZM122 62h22v26h-22Z" />
            <path fill="#EA3E58" d="M10 74h20v14H10Z" />
            <path fill="#3783E7" d="M122 72h22v16h-22Z" />
            <path fill="#C98B4A" d="M8 62h24v5H8ZM120 58h26v5h-26Z" />
          </g>
          <path
            fill="none"
            stroke="#8A5A2B"
            stroke-width="4"
            stroke-linecap="round"
            d="M140 54 152 24"
          />
          <path fill="#9742C5" d="M150 26c-1-6 2-11 6-14 2 5 1 11-3 15Z" />
        }
        @case ('radio') {
          <path fill="#D7EEEB" d="M0 0h160v96H0Z" />
          <path fill="#BFE0DB" d="M0 0h160v20H0Z" opacity=".6" />
          <path fill="#C98B4A" d="M0 74h160v22H0Z" />
          <path fill="#B37A3C" d="M0 74h160v5H0Z" />
          <path stroke="#1E2A3B" stroke-width="3" stroke-linecap="round" d="M44 36 70 14" />
          <circle cx="71" cy="13" r="3.500" fill="#F27E62" />
          <rect x="18" y="34" width="78" height="42" rx="9" fill="#127370" />
          <path fill="#0F6B63" d="M18 66h78v2a8 8 0 0 1-8 8H26a8 8 0 0 1-8-8Z" />
          <circle cx="41" cy="54" r="13" fill="#FFF8EA" />
          <circle cx="41" cy="54" r="8" fill="#E7D9B8" />
          <circle cx="41" cy="54" r="3.500" fill="#1E2A3B" />
          <rect x="62" y="42" width="26" height="9" rx="3" fill="#FFE7A6" />
          <path stroke="#D9573F" stroke-width="2.500" stroke-linecap="round" d="M72 42v9" />
          <circle cx="66" cy="62" r="4" fill="#FFC83D" />
          <circle cx="78" cy="62" r="4" fill="#FFC83D" />
          <path
            fill="none"
            stroke="#1E2A3B"
            stroke-width="4"
            stroke-linecap="round"
            d="M128 76V52"
          />
          <path fill="#1E2A3B" d="M114 74h28v5h-28Z" />
          <rect x="118" y="22" width="20" height="32" rx="10" fill="#FFC83D" />
          <path fill="#F2A92A" d="M118 40h20v4a10 10 0 0 1-20 0Z" />
          <path
            stroke="#1E2A3B"
            stroke-width="2"
            stroke-linecap="round"
            opacity=".5"
            d="M123 30h10M123 35h10"
          />
        }
        @case ('mesaj') {
          <path fill="#DBF0F6" d="M0 0h160v96H0Z" />
          <path fill="#C5E4EE" d="M0 82c50-10 110-10 160 0v14H0Z" />
          <circle cx="24" cy="30" r="13" fill="#FFE7A6" />
          <path fill="#8A5A2B" d="M11 28c0-9 6-14 13-14s13 5 13 14c-5-6-21-6-26 0Z" />
          <circle cx="19.500" cy="32" r="1.600" fill="#1E2A3B" />
          <circle cx="28.500" cy="32" r="1.600" fill="#1E2A3B" />
          <path
            fill="none"
            stroke="#1E2A3B"
            stroke-width="1.800"
            stroke-linecap="round"
            d="M20 37c3 2 5 2 8 0"
          />
          <path
            fill="#FFF8EA"
            d="M46 14h70a8 8 0 0 1 8 8v14a8 8 0 0 1-8 8H56l-12 8 4-10V22a8 8 0 0 1-2-8Z"
          />
          <path
            stroke="#1E2A3B"
            stroke-width="3.500"
            stroke-linecap="round"
            opacity=".5"
            d="M58 25h52M58 34h34"
          />
          <path
            fill="#2E9BB8"
            d="M44 54h72a8 8 0 0 1 8 8v12l6 10-14-4H44a8 8 0 0 1-8-8V62a8 8 0 0 1 8-8Z"
          />
          <path
            stroke="#FFF8EA"
            stroke-width="3.500"
            stroke-linecap="round"
            d="M48 65h60M48 73h40"
          />
          <circle cx="140" cy="66" r="11" fill="#FFC83D" />
          <path
            fill="none"
            stroke="#1E2A3B"
            stroke-width="2.500"
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M140 60v7l4 3"
          />
        }
        @case ('scris') {
          <path fill="#F6EAC9" d="M0 0h160v96H0Z" />
          <path fill="#EBD9AC" d="M0 78h160v18H0Z" />
          <path fill="#FFF8EA" d="M18 16h62v64H18Z" transform="rotate(-4 49 48)" />
          <g transform="rotate(-4 49 48)">
            <path stroke="#BFD9E6" stroke-width="2" d="M26 32h46M26 42h46M26 52h46M26 62h46" />
            <path stroke="#F27E62" stroke-width="1.500" d="M32 18v60" />
            <path
              stroke="#1E2A3B"
              stroke-width="3"
              stroke-linecap="round"
              opacity=".6"
              d="M37 32h20M37 42h28"
            />
            <g fill="#6F5230">
              <circle cx="22" cy="26" r="2.500" />
              <circle cx="22" cy="38" r="2.500" />
              <circle cx="22" cy="50" r="2.500" />
              <circle cx="22" cy="62" r="2.500" />
              <circle cx="22" cy="74" r="2.500" />
            </g>
          </g>
          <path fill="#FFF8EA" d="M88 40h58v38H88Z" />
          <path fill="#EBD9AC" d="M88 40l29 22 29-22v4l-29 22-29-22Z" />
          <circle cx="117" cy="64" r="8" fill="#D9573F" />
          <path fill="#B84A33" d="M113 64l3 3 6-6-1.500-1.500L116 64l-1.500-1.500Z" />
          <path fill="#FFC83D" d="M96 10l10 7-24 34-10-7Z" />
          <path fill="#FFF8EA" d="M72 44l10 7-12 5Z" />
          <path fill="#F27E62" d="M96 10l4-5c2-2 4-2 6-1l3 2c2 2 2 4 1 6l-4 5Z" />
          <circle cx="136" cy="22" r="11" fill="#FFF8EA" />
          <circle cx="136" cy="22" r="8" fill="#DBF0F6" />
          <path fill="#D9573F" d="M136 16l3 6h-6Z" />
          <path fill="#1E2A3B" d="M136 28l-3-6h6Z" />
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
export class PracticeSceneComponent {
  readonly game = input.required<PracticeGameId>();
}
