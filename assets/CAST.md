# Customers and staff

The 28 adult performers in this game have original fictional identities and wardrobes. Their anatomical base meshes, morph inputs, some surface textures, hair, and clothing meshes come from the [MakeHuman community's CC0 assets](https://www.makehumancommunity.org/mpfb/faq/build_other_chargen.html). Thanks to Data Collection AB, Joel Palmius, Jonas Hauquier and the MakeHuman contributors. See the [system pack](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html) and the [MPFB data license](https://github.com/makehumancommunity/mpfb2/blob/30c159e4632ce72a6c0c6ec9650987cf432608cc/LICENSE.md). The importer reads data only. The game includes no MakeHuman or Blender runtime code. The Bloodmart project license does not restrict your rights to the public-domain source assets.

## Refit the cast

The runtime already includes the outputs. These steps are only for artists who want to change the body proportions, materials, wardrobe, rig weights, or expressions. Use a POSIX shell, Python with venv, Node, curl and unzip. Fetch the pinned data once. The uncompressed downloads require several gigabytes of temporary space.

```sh
npm ci
node tools/cast/source.mjs
python3 -m venv .work/py
.work/py/bin/python -m pip install -r tools/cast/requirements.txt
node tools/cast/atlas.mjs
.work/py/bin/python tools/cast/build.py
npm run compile
```

- Edit [the role definitions](../tools/cast/roles.json) in the same order as [the customer directory](../content/people.mjs). Slots 24–27 belong to the staff. The tools fit and decimate the meshes, build the near and distant triangle lists, sew in the four-weight rig, and produce a bind pose table in Blood.
- [The clothing prints](../tools/cast/prints.mjs) are vector designs. [The accessories](../tools/cast/accessories.py) include procedural hats, visors and eyewear. [The groomer](../tools/cast/groom.py) fits curls and beards to each face. Fitted eye pivots drive gaze, blink and catchlights at the counter. The shared garment and head atlas contains the low-detail views as well.
- The packed meshes in [web/cast](../web/cast) are gzipped binary data. Their header contains the signature, vertex count and two index counts, all little-endian 32-bit words. Each vertex takes 38 bytes. The near and far triangles reference the same vertex buffer with unsigned 16-bit indices. See [the loader](../web/game/cast.js) and [the WebGL vertex declarations](../vendor/blood-xr/host/gl/skin.js).
- [Blood](../game/people.blood) solves the joint hierarchy for each shopper and generates expression weights for blinking, speech, smiling and frowning. The GPU applies the resulting shared pose to both eyes.
