<img src="assets/icon.svg" width="64" height="64" alt="">

# Bloodmart

A convenience store sim for Meta Quest, Android XR, desktop and phones, written in Blood with Blood XR. [Play it in your browser](https://nearbycoder.github.io/bloodmart/play.html) or [see the site](https://nearbycoder.github.io/bloodmart/).

![Night Shift: a raccoon and a customer at the till](web/media/cover.webp)

Built in [T3 Code](https://t3.codes). MIT licensed. Art, cast and sound sources are listed in `assets/`.

## Playing in a headset

The first time you put a headset on, a short training shift starts. It teaches every job by hand and then drops you into career mode. You can replay it from the shift book.

| | Controllers | Bare hands |
| --- | --- | --- |
| Pick up | Hold the trigger or grip | Hold a pinch |
| Press a button | Touch it, or point and pull the trigger | Touch it, or point and pinch |
| Walk | Left stick | Swing both arms |
| Turn, teleport | Right stick sideways, forward | |
| Go to any station | Hold the trigger in empty air, point at a sign, let go | Hold a pinch in empty air, point at a sign, let go |
| Counter height | Grab the yellow knob and move it | Same |
| Shift book | B or Y | Palm to your face |
| Hint | A or X | "What do I do?" in the shift book |

Settings has arm length, grab range, seated or standing, left-handed till, walking comfort and an assisted mode with one-press shortcuts.

## A night at work

Every shift after the first has a twist, such as a full moon, a coach party or coupon day, and three goals on the clipboard beside the till. Quick, careful service fills the tip jar. A perfect order wins over a regular, who leaves a photo for the board behind you. There are 24 to collect. The counter radio has three stations.

Night Drip plays *Fluorescent Hours* between live sets. In **Settings → Sound & play** you can adjust Music, Voices and Effects separately. Turn Voices off to keep the manager's captions. See the [sound credits and transcripts](assets/SOUND.md).

## Testing

`node tests/browser.mjs shift` works a whole shift in the emulated headset, once with controllers and once with bare hands, and settles every kind of trouble by hand.

`node tests/browser.mjs audio` checks the mix during checkout, headset re-entry and touch play with missing audio files.

`npm run verify` compiles, builds and runs everything. `node tests/browser.mjs learn` plays the training shift in an emulated headset with controllers, bare hands and a left-handed till, following only the coach's hints.

`node tools/site/film.mjs` shoots the site's clips and trailer in the emulated headset, with the game's own sound (needs ffmpeg). `node tools/site/capture.mjs` takes the store photographs.
