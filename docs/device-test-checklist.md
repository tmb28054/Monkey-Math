# Fire tablet test checklist (M7)

This part needs a real tablet. It has not been run. Tick each item and note the tablet model and Fire OS version.

## Install and start
- [ ] APK installs with `adb install -r`.
- [ ] App starts in under 5 seconds and shows the profile screen.
- [ ] Rotating the tablet keeps the screen usable in portrait and landscape, and mid-question input is not lost.

## Profiles and progress
- [ ] Create two monkeys. Duplicate names are refused (any capitals).
- [ ] Long press a profile removes it only after confirming.
- [ ] Play level 1 to 11 correct answers. Level 2 unlocks and the celebration plays. The level map shows 21 levels.
- [ ] Close the app completely and reopen. Level progress is still there.

## Speech and sound
- [ ] Each question is read aloud. Math words are spoken ("plus", "times"), not symbols.
- [ ] If there is no voice, Settings shows the note and the app still works.
- [ ] "Good job, you're doing great" style praise is spoken on correct answers.
- [ ] Sound effects play. Turning sound or speech off in Settings takes effect at once.

## Teaching animations (miss one on purpose)
- [ ] Levels 1-3: bananas appear, are put together or crossed out, the answer is shown.
- [ ] Levels 4-6: a bunch of 10 forms or opens.
- [ ] Levels 7, 8, 12, 13: the story fits on screen in both orientations, is read aloud, and its numbers stand out. A miss re-reads the story, shows the sum, then plays the matching lesson.
- [ ] Level 9: the monkey hops by X to the missing number.
- [ ] Level 10 and 11: hops forward and back with the hop counter.
- [ ] Levels 14-15: factor tree rows appear, primes are green.
- [ ] Levels 16-21: the working appears line by line (for example 14 x 5 becomes 7 x 10, and 70 / 5 becomes 140 / 10).
- [ ] Animations stay smooth (about 30 fps or better) on a Fire HD 8.
- [ ] Tapping to skip only works after about 2 seconds.

## Offline and sync (after `deploy.py`)
- [ ] Airplane mode: play a level. Nothing breaks.
- [ ] Turn wifi on. Settings shows the waiting count dropping to 0 within a few minutes, or after **Sync now**.
- [ ] The CloudWatch dashboard shows active minutes, success rate and most-missed problems for the child's name.
- [ ] Leave the tablet idle for 10 minutes on a question. The day's minutes grow by no more than about 2 minutes.
- [ ] Put the app in the background for over a minute, then return. A new session starts.
