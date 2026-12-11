# <Course name> — design doc

Copy this file to `docs/courses/<id>.md` and its plan to `<id>.plan.json`. Method and checklist:
[../course_method.md](../course_method.md). Keep the prose short; the plan file is what the tools read.

## Identity

- **Story** (one sentence a player could repeat):
- **Motif** (what recurs, where it peaks):
- **Palette**: ground · shadow · accent · light, and how it shifts down the run.
- **Sound** (optional): the room tone or a sound that marks the course.

## Sketch map

`node tools/course-sketch.js <id>` → `<id>.svg`. Paste the lint result here.

## Rooms

| # | Room | s (u) | time | Ground | Edge | Width | Density | Job | Kit |
|---|---|---|---|---|---|---|---|---|---|
| 1 | | | | | | | | build / payoff / release | |

For each room, a few lines below the table: what the player sees first (the threshold), the vignettes
(2–4 small arrangements that tell the story), and what changes in the script.

## Signature moments

| # | Name | Where | Landmark + feature | Framing (how you see it coming) |
|---|---|---|---|---|
| 1 | | first third | | |
| 2 | | middle | | |
| 3 | | finale | | |

## Phrases

Build → payoff → release, one line per phrase, with the beat times.

## Engine needs

What this course needs that the engine doesn't have yet (room tokens, new props, ground paint,
camera, run-strip icons, voice lines). Shared needs go in course_method.md.

## Checklist

Copy the checklist from course_method.md and tick it.
