# Sound

The 37 MP3s in `web/sound` were made for Bloodmart with OpenAI Sound. The
game ships trimmed and levelled web encodes under the project's MIT license.
The runtime also builds the scan melody, chimes, coin plinks, camera shutter,
footsteps, thunder, customer chatter, room echo and three radio sets in
`web/game/synth.js`.

## Night radio and the manager

Night Drip alternates its live set with **Fluorescent Hours**, an original
one-minute instrumental for slightly detuned electric piano, soft drums and
restrained bass. The record resolves before the next set starts. Its download
waits for a gesture and an active station. If it is unavailable, the local set
keeps playing. Aisle Five and Tail Lights still play their own sets.

One adult VoiceCaster catalog performer reads six original lines. The two
greetings and sign-offs alternate with the shift number. The other lines play
at most once apiece in a shift, with room between calls. The same words appear
on the HUD, VR register or shift book. The transcript used at runtime lives
in `web/game/manager.js`.

| File | When | Caption |
| --- | --- | --- |
| manager-till.mp3 | Odd shift opens | There you are. The till's yours. |
| manager-scanner.mp3 | Even shift opens | I saved you the good scanner. |
| manager-crumbs.mp3 | Raccoon | Deputy Crumbs again. Give him a snack. |
| manager-leak.mp3 | Cola geyser | Soda leak. Red valve under the fountain. |
| manager-counted.mp3 | Paid odd shift | Till's counted. Thanks for staying late. |
| manager-coffee.mp3 | Paid even shift | That's your shift. Coffee's on me. |

## Checkout and weather

The reader chirps once per successful scan (`barcode.mp3`). Coin change
lands in the tray (`change.mp3`), the last tip hits glass (`tip-jar.mp3`)
and the receipt motor winds and cuts paper (`receipt.mp3`). The original
cues cover missing downloads. The rain loop on the awning (`awning.mp3`)
was crossfaded at the seam and follows the storm and the player's distance
from the storefront. All twelve additions together take 862,668 bytes.

**Settings → Sound & play** has a master volume and separate Music, Voices
and Effects levels on this device. Voices off keeps the captions. Dialogue
Quiet also hides the chatter. Pausing silences the shop. Test scanner plays
only when the master and Effects are audible.

## Original effects

The following 25 prompts are from the original December 23, 2026 session.
The results were trimmed, levelled and encoded to MP3 with ffmpeg.

## bag.mp3

Very crisp ASMR studio foley of sliding a package into a thin grocery bag, a sharp paper and plastic crinkle and soft padded thump. One brief movement audible immediately.

## beep.mp3

Studio sound effect on a silent background, a single authentic successful grocery store barcode scanner beep at the very beginning. Crisp, clean high electronic chirp with a soft fast release and tiny shop acoustic reflection. Close to the register. Only one short bright beep, then silence. No voices, no music.

## buzz.mp3

An isolated old point of sale terminal transaction declined error sound, low and brief electronic buzzer, two short staccato pulses with no other sounds.

## coin.mp3

One small silver quarter coin dropped a few inches into a cash register till. A single clear tiny metallic clink, couple tiny bounces then still. Close and dry.

## cooler.mp3

Quiet interior of an empty American convenience store at night. A constant soft low whir of a glass refrigerator fan, gentle fluorescent hum, delicate rushing air, subtle motor rumble. A relaxing stable seamless ambient loop with no identifiable events or changes.

## crate.mp3

Close foley of a cardboard shipping carton landing on a wooden shelf with a soft thud, then the two top flaps opening with cardboard rustle.

## cup.mp3

A coffee shop self-serve drink machine button clack and stream of fizzy soda rapidly filling a paper cup over ice, gently rattling ice and soft fizz at the end. Single concise close-up foley.

## door.mp3

A retro convenience store door opening with a bright mechanical double bell ding-ding and soft short sliding whoosh as it closes, from just inside the shop. Cozy, clear, warm and familiar.

## drawer.mp3

An old retail cash register spring-loaded cash drawer abruptly opening with a satisfying sharp metallic KA-CHING, tray sliding open, one little bell ding, a soft jumble of loose coins settling in plastic compartments. Very close dry foley on silence, isolated single event.

## fry.mp3

Close foley of gently sizzling hot dogs on a small hot grill. A textured fizz with occasional grease pops, constant looping.

## glass.mp3

Close sound of a glass display fridge door opening with a small pneumatic suction pop then closing with a pleasing firm cushioned thud.

## mop.mp3

A wet cotton mop pressed across a commercial tiled floor once with a satisfying squelch and a quick soft swish, back and forth. Close foley microphone.

## oven.mp3

Single old electric microwave oven closing with a clunk, whirring for one second then timer bell ding. Short clean dry foley.

## pennies.mp3

A big handful of pennies and nickels spilled all at once from a purse onto a hard counter. A crisp busy metallic cascade of many coins hitting, spinning, jingling and settling. Satisfying and very close. No other sounds.

## power.mp3

Short circuit in an old fluorescent ceiling light. Authentic brief electric fizzle, sudden relay click as power fails, and gentle falling pitched whirr as a fan motor comes to rest.

## print.mp3

Close dry foley of a convenience store thermal receipt printer. A short motorized high pitched whir of paper spooling outward for one second and a distinct little ratcheting kerchunk as the paper tears off.

## rain.mp3

Close naturalistic stereo rain falling on shop windows and wet city road outside at night, heard from indoors, tiny water droplets tinkle on glass, soft distant swish of one passing car around the middle. Warm and calming. Seamlessly looping with steady neutral texture at start and end.

## slush.mp3

A slushie machine dispensing a thick frozen slush into a cup with a juicy wet fizzy grinding shhhh and short glugs, lever clacks shut at the end.

## splash.mp3

A large cup full of soda and ice accidentally hits the tile floor, sudden wet splat and the ice scatters. Close up foley.

## spook.mp3

An eerie but humorous ghostly wind whistle passes slowly from left to right, soft scraping metal shelves and the gentle rattle of a glass jar in an empty dark supermarket, then still. Non-musical sound design.

## tap.mp3

Studio macro foley: one satisfying chunky vintage mechanical plastic point-of-sale keyboard switch pushed down and released, soft low clack, no other sounds.

## thud.mp3

An aluminum soda can full of soda being set down on a laminate checkout counter with a confident, satisfying single thock and faint aluminum ring.

## till.mp3

Opening a well used mechanical cash register with a bright clear satisfying bell ding, a loud sliding metallic drawer rolling on springs, and a cascade of clinking coins. Starts immediately. Very close detailed foley.

## traffic.mp3

Single passenger car moving past an open window in pouring rain, deep engine approaching at a distance, gradually comes close, splashes through a puddle, whoosh and trails off into silence.

## trash.mp3

Pulling a large heavy plastic trash bag out of a round trash can and snapping the lid shut, plastic crackling rustle and hollow clunk. Close up.
