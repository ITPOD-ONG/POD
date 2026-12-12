# Performance

What the Phase 7 refactoring costs at load time, how it was measured, and how to measure again. Everything here was
measured on one Windows development machine in headless Chromium. It compares two builds on the same machine. It
does **not** predict how fast the prototype is on a phone: that needs real devices (see "Not measured").

## Summary

- **Same work, more files.** The refactored page runs the same code as the reference. It loads 46 script files
  instead of 15 (31 more module files) and creates 31 more DOM nodes (those `<script>` elements). At full speed it
  spends at most 16 ms more running scripts and 22 ms more on layout, style time is unchanged, and the JavaScript
  heap is 0.1 to 0.3 MB larger.
- **Load cost:** at full speed, first paint comes 24–68 ms later (+3% to +9% on the map and roleplay screens, +24%
  on the light world-selection screen) and DOMContentLoaded 30–57 ms later. With the CPU slowed down four times,
  the world-selection screen paints about 200 ms later (712 → 916 ms); on the heavy screens the loads vary by 1 to
  2 seconds from run to run in both copies, and the medians do not separate them. The cause is reading and compiling
  31 more small files before the page can render: each classic `<script>` must load before the parser continues.
- **Over HTTP** (both copies served from this machine) the cost is of the same size, and the page makes 31 more
  requests: 56–57 instead of 25–26.
- **No change after load.** The same logic runs once the page has loaded, so animation, interaction and sound
  behave as before (the browser suites check them; frame rate was not measured). The equivalence check found the
  rendered result identical in all 49 scenarios.

## Measurements

`node tools/prototype/measure-load.mjs`, alternating the reference and the refactored copy, 3 s settle time. Unless stated
otherwise: 7 loads per screen and copy, both opened from `file://`. Medians, in milliseconds unless noted.
"Reference" is the pre-Phase 7 copy, "now" the refactored one.

### Full CPU speed

| Screen | First paint (reference → now) | DOMContentLoaded | Load event | Main-thread long tasks | JS heap |
|---|--:|--:|--:|--:|--:|
| World selection, 390 px | 164 → 204 | 71 → 103 | 141 → 185 | 0 → 0 | 2.4 → 2.5 MB |
| Map after 3 lessons, 390 px | 760 → 828 | 498 → 555 | 649 → 717 | 633 → 658 | 2.4 → 2.5 MB |
| Map after 9 lessons, 1440 px | 828 → 868 | 522 → 578 | 695 → 742 | 680 → 706 | 2.5 → 2.5 MB |
| Roleplay scene, 390 px | 764 → 788 | 496 → 526 | 728 → 757 | 760 → 762 | 3.3 → 3.6 MB |

The ranges of the seven loads overlap on the three heavy screens. Every world-selection load of the refactored copy
(first paint 184–240 ms) was slower than the reference median (164 ms).

### CPU slowed down four times

| Screen | First paint (reference → now) | DOMContentLoaded | Load event | Main-thread long tasks | JS heap |
|---|--:|--:|--:|--:|--:|
| World selection, 390 px | 712 → 916 | 350 → 473 | 685 → 914 | 207 → 220 | 2.4 → 2.5 MB |
| Map after 3 lessons, 390 px | 4,132 → 3,964 | 3,139 → 3,037 | 4,052 → 3,863 | 3,942 → 3,728 | 4.1 → 4.5 MB |
| Map after 9 lessons, 1440 px | 4,484 → 4,280 | 3,352 → 2,929 | 4,373 → 4,162 | 4,450 → 4,201 | 7.0 → 5.9 MB |
| Roleplay scene, 390 px | 3,488 → 4,092 | 2,787 → 3,117 | 3,995 → 4,436 | 6,759 → 6,814 | 4.7 → 5.5 MB |

Slowed down, the seven loads of one heavy screen are 1.1 to 2.1 s apart from fastest to slowest, in both copies
(first paint of the map after 3 lessons: 3,368–4,888 ms now, 3,720–4,816 ms before). Their medians go both ways, 4–5%
faster on the maps and 17% slower in the roleplay scene, so these screens show no difference this measurement can
resolve. The heap also varies with garbage-collection timing (5.4–8.4 MB on one screen). The world-selection screen
does show the cost: every refactored load (first paint 844–1,136 ms) was slower than the reference median (712 ms).

### Over HTTP, full CPU speed

The standalone export and the reference, each served by `tools/prototype/serve.mjs` on this machine (HTTP/1.1, no network
latency), 5 loads per screen and copy:

| Screen | First paint (reference → now) | DOMContentLoaded | Load event | Requests |
|---|--:|--:|--:|--:|
| World selection, 390 px | 220 → 240 | 121 → 153 | 203 → 227 | 25 → 56 |
| Map after 3 lessons, 390 px | 700 → 748 | 523 → 592 | 589 → 650 | 26 → 57 |
| Map after 9 lessons, 1440 px | 764 → 820 | 561 → 615 | 636 → 691 | 26 → 57 |
| Roleplay scene, 390 px | 672 → 728 | 515 → 574 | 666 → 720 | 26 → 57 |

The cost is of the same size as from `file://`: first paint 20–56 ms later. Every request went to the local server
(`history/REFACTOR_REPORT.md`, section 10). Over a real network each of the 31 extra requests costs more, so a hosted
copy will show a larger gap than this (assumption, not measured; HTTP/2 reduces it).

Raw samples: `D:\Development\POD-backups\20261212-phase7-evidence\performance\` (`file-cpu1.json`,
`file-cpu4.json`, `http-cpu1.json`).

## What the prototype already does to stay light

These existed before Phase 7 and were kept unchanged:

- The map pauses its animations while it is scrolled out of view (`IntersectionObserver`).
- **Lite** detail draws fewer decorative extras and loops; **Calm** and reduced motion stop them.
- The roleplay scene clock stops while the tab is hidden, and the audio engine suspends its context.
- Sound is synthesised on demand; no audio files are downloaded.

## If the load cost matters

The prototype is a review tool opened from a file or a static host, so Phase 7 accepted the cost of separate files
for the sake of readable modules. If it ever matters (for example on slow devices during a review session), the
options are, in order of effort:

1. **Serve it over HTTP/2** (any modern static host). Many small files then share one connection.
2. **A concatenated copy for distribution**: join the module files in `index.html` order into one script when
   exporting. The page logic would not change, but it adds a build step, which needs an approved decision.

Production does not inherit this cost: the Next.js app bundles its own code.

## Not measured

- **Real devices.** No phone or tablet was measured. Run the suites and a manual check on a mid-range Android phone
  and an older iPhone before relying on any number here (`AGENTS.md`, sponsor release checks).
- **Lighthouse.** Not run. It needs a hosted copy (for example the standalone export behind a static server).
- **Frame rate during animation** and memory over a long session: not measured. Both run the same code as before.

## How to measure again

From the repository root, with Playwright available (`TESTING.md`, "Setup"):

```sh
# compare with a reference copy (alternating loads); --cpu 4 slows the CPU down four times
POD_REF_APP=file:///…/pod-reference/index.html node tools/prototype/measure-load.mjs --runs 7
node tools/prototype/measure-load.mjs --runs 7 --cpu 4 --json results.json
```

On Windows PowerShell, set the variable first: `$env:POD_REF_APP = 'file:///…/index.html'`. Close other heavy
programs and do not run the test suites at the same time: both copies are measured on the same machine, but a busy
machine widens the ranges. `POD_APP` and `POD_REF_APP` may also be `http://` addresses, for example two copies served
by `tools/prototype/serve.mjs` on different ports.
