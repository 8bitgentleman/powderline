# Where braids and corner cuts fit on the four courses

2026-12-15, after PR #27 (v0.47.0) added `t<len>:<surf>@l0,l1` lanes and `A<ds>` corner cuts. Matt said build them (2026-12-15). **Built in v0.48.0:** the Logger's Cut and Trident braids and the Glasswing timber cut.
The sections below are the original analysis. Images were made with `pl shoot --replace` on unchanged source.

## Braids (per-lane surfaces)

The scan looked for stretches with w ≥ 300, and then checked each room's play rule in `docs/courses/*.md`.
Braids only matter where the rule is already about picking a line.

| Rank | Room | Why | Script change |
|---|---|---|---|
| 1 | **First, Logger's Cut** (s 18200–20996) | The room rule is "deep powder drags unless you stay in the logging ruts", but today the ruts don't exist. Two pack ruts in the powder make that rule real, and they read clearly in daylight. | `Zlogger t:pow w220` → `Zlogger t:pow w220 t2700:pack@-75,-45 t2700:pack@45,75` |
| 2 | **Couloir, The Trident** (s 26404–31916) | The rule is "the violet lane is bare ice and the fastest". Today all three lanes ride the same. Make the violet lane real ice and the magenta rail lane powder, so the rails are how you keep speed there. | `Ztrident w380` → `Ztrident w380 t3000:pow@-200,-110 t3000:ice@110,200` |
| 3 | Pocket, glades (s 42896–46904) | A groomed cat track through the powder and the islands. | to sketch |
| 4 | First, Sunny Meadow; Glass, Pylon Icefall | Wide, open and short on choices. A braid would add one. | to sketch |

![Logger's Cut](img/limits/place_logger.jpg)
![Trident](img/limits/place_trident.jpg)

At night (Trident) the lane paint is faint, and the gantry lights carry most of the colour. If it ships, the ice
lane wants a brighter glare.

## Corner cuts

The scan found **no natural spot**. Our courses bend in gentle 25–45° berms, and the best straight-line skip
anywhere saves only 68–188 units, which isn't worth a kicker. So every corner cut means reshaping a stretch into the
dogleg the lab uses (`K3 A1520:220 s40 r70:220 s260 l140:220 s260 r70:220`). That moves everything downstream, so
pars change and props need checking.

| Rank | Spot | Verdict |
|---|---|---|
| 1 | **Glass, timber** (reuse the K3 at s 22632) | Best fit. The dogleg reads well at dusk, with trees inside the bend. The landing ds still needs tuning: as mocked, the landing is about 75° off the line, and the reshape crosses itself downstream (`over=1`). |
| 2 | Couloir, Icefall (new K3 at s ~40800) | Fits the release room, but the dark ice hides the dogleg. It would need a lit deck and lit red dashes. |
| ✗ | Pocket, canyon | Pocket's hand-placed scenery breaks when the line moves. Too messy. |
| ✗ | Couloir, Mill Row switchbacks | The room is already the busiest on the mountain. |

Matt's rule (use sparingly, hard, costly to miss) means **one per course at most**. Start with Glasswing only.

![Corner cut mocks: glass timber, couloir icefall, pocket canyon](img/limits/place_cuts.jpg)

## As built (v0.48.0)

![Logger's Cut ruts](img/limits/built_logger.jpg)
![Trident lanes](img/limits/built_trident.jpg)
![Glasswing corner cut](img/limits/built_glass_cut.jpg)

- Logger's Cut: `t1870:pack@-75,-45 t1870:pack@45,75`, measured over s 18300-20000: rut 6.1-6.3 s, powder 7.0 s.
- Trident: over s 26500-29400 (holding a lane): ice 8.82 s, rail lane in powder 8.91 s, centre (K4) 9.52 s. Before, the rail lane was the fastest (8.25 s).
- Glasswing: the snake is shorter than the old straight in reach, so straights after it grew (s400/s300) to keep the course
  from crossing itself. Short landings in the bends now miss. At the lip, a plain pop makes it down to about 260 and no pop misses up to about 290.
