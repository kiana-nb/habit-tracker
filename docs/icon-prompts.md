# Icon prompts for ChatGPT

How to use:

1. Open a new ChatGPT chat and attach `mockups/pixel-raw/icon-sheet.png` as the style reference.
2. Paste the **style block** once, then one **sheet prompt** per message.
3. Save each result as `sheet-<n>.png` and hand the files over. They get cut into 128×128 sprites
   in `app/public/px/` and added to the icon picker, using the names in each list, in reading order.

Every sheet is a 4 × 4 grid of 16 icons, read left to right and top to bottom.

---

## Style block (pixel art)

```
Use the attached image as the exact style reference. I will ask you for more icon sheets in this same style.

Style rules for every sheet:
- Cozy pixel art, same pixel size, outline weight and shading as the reference.
- Soft sage-green main palette with cream, warm wood, pale pink, lavender and soft yellow accents, just like the reference.
- Each icon is one object (no people, no faces except where asked), sitting on a small tuft of leaves and grass
  with one or two tiny white, pink or lavender flowers, like the reference. Small yellow sparkles or motion ticks are fine.
- Square image, 1024 × 1024, transparent background (no paper texture, no shadow on the background).
- A 4 × 4 grid of 16 icons. Every icon is centered in its own equal cell, with the same visual size and clear empty
  space around it. Nothing crosses into a neighbouring cell.
- No text, no letters, no numbers, no labels, no grid lines, no borders.
Reply "ready" and wait for the first sheet.
```

## Sheet 1: movement and sport

```
Sheet 1, 16 icons in this order:
1 swim: swim goggles over a small blue water wave
2 walk: a short dirt path with footprints
3 bike: a small green bicycle
4 yoga: a rolled sage yoga mat
5 stretch: a looped green resistance band
6 hike: a small backpack in front of a tiny mountain
7 jump rope: a jump rope with wooden handles
8 football: a soccer ball
9 basketball: a basketball
10 tennis: a tennis racket with a ball
11 dance: a pair of pale pink ballet shoes
12 stairs: a short wooden staircase
13 boxing: a pair of green boxing gloves
14 climb: a carabiner with a coiled rope
15 skate: a skateboard
16 strength: a kettlebell
```

Names: `swim walk bike yoga stretch hike jumprope football basketball tennis dance stairs boxing climb skate kettlebell`

## Sheet 2: self-care and health

```
Sheet 2, 16 icons in this order:
1 shower: a shower head with water drops
2 bath: a small bathtub with bubbles
3 shave: a razor with a puff of shaving foam
4 hair: a wooden comb
5 floss: a dental floss box with a strand of floss
6 nails: a small nail polish bottle
7 shampoo: a shampoo bottle with bubbles
8 sunscreen: a sunscreen tube with a tiny sun
9 face mask: a jar of face cream with a leaf label
10 perfume: a small perfume bottle
11 weigh: a bathroom scale
12 eye rest: a sleep eye mask
13 cold shower: a shower head with a snowflake
14 checkup: a stethoscope
15 shake: a protein shaker bottle
16 veggies: a small bowl of salad
```

Names: `shower bath shave comb floss nails shampoo sunscreen facemask perfume scale eyemask coldshower checkup shake salad`

## Sheet 3: home and chores

```
Sheet 3, 16 icons in this order:
1 make bed: a neat bed with a folded blanket
2 clean room: a broom with a small dust pile
3 vacuum: a small vacuum cleaner
4 laundry: a washing machine
5 fold clothes: a stack of folded clothes
6 dishes: a stack of clean plates with a sponge
7 cook: a cooking pot with steam
8 groceries: a woven basket with bread and vegetables
9 trash: a small trash bin with a lid
10 water plants: a watering can with drops
11 declutter: an open cardboard box
12 iron: a clothes iron
13 wipe: a spray bottle and a cloth
14 feed pet: a pet bowl with food
15 walk dog: a dog leash with a collar
16 meal prep: a lunch box with food
```

Names: `bed broom vacuum laundry clothes dishes cook groceries trash wateringcan declutter iron spray petbowl leash lunchbox`

## Sheet 4: creativity and learning

```
Sheet 4, 16 icons in this order:
1 paint: a painter's palette with a brush
2 draw: an open sketchbook with a pencil
3 guitar: an acoustic guitar
4 piano: a small piano keyboard
5 sing: a microphone
6 photo: a camera
7 write: a fountain pen with an ink drop
8 language: two speech bubbles
9 code: a small laptop window with code brackets drawn as shapes, no letters
10 study: a graduation cap on a stack of books
11 chess: a chess knight piece
12 puzzle: a few puzzle pieces
13 knit: a ball of yarn with knitting needles
14 pottery: a clay vase on a pottery wheel
15 podcast: headphones
16 calligraphy: a reed pen with an ink pot
```

Names: `paint sketch guitar piano mic camera pen language code study chess puzzle yarn pottery headphones calligraphy`

## Sheet 5: mind, people and quitting

```
Sheet 5, 16 icons in this order:
1 pray: prayer beads
2 gratitude: a small letter with a heart
3 call family: a phone with a little heart
4 friends: two cups clinking
5 volunteer: an open hand holding a heart
6 save money: a piggy bank with a coin
7 budget: a wallet
8 no phone: a phone with a small sleeping "z" shape drawn as a curl, no letters
9 no sugar: a candy with a red cross over it
10 no smoking: a cigarette with a red cross over it
11 no junk food: a burger with a red cross over it
12 screen time: an hourglass
13 breathe: soft swirling wind lines around a leaf
14 wake early: an alarm clock
15 plan the day: a clipboard with a checklist
16 inbox: an envelope
```

Names: `tasbih gratitude call friends volunteer piggybank wallet nophone nosugar nosmoke nojunk hourglass breathe alarm planner envelope`

## Sheet 6: everyday tasks

```
Sheet 6, 16 icons in this order:
1 shopping: a shopping cart
2 parcel: a wrapped parcel box
3 appointment: a small calendar page with a heart
4 bill: a paper receipt
5 bank: a small bank building
6 car: a small green car
7 fuel: a fuel pump
8 gift: a wrapped gift
9 birthday: a birthday cake with candles
10 travel: a suitcase
11 ticket: a ticket
12 keys: a pair of keys on a ring
13 document: a folder with papers
14 haircut: scissors
15 repair: a wrench
16 mail: a mailbox
```

Names: `cart parcel appointment bill bank car fuel gift cake suitcase ticket keys document scissors wrench mailbox`

---

## Illustration style: sample first

Send this alone, in a new chat, with `mockups/pixel-raw/icon-sheet.png` attached. If the sample is approved,
the same block is reused with each sheet prompt above (replace the style block).

```
Use the attached image only as a reference for subject, palette and mood, not for technique.
Redraw these 4 icons from it as a 2 × 2 sheet: 1 the pink lotus, 2 the green journal with pencil,
3 the glass of water, 4 the green sneaker.

Style:
- Soft flat illustration, NOT pixel art: smooth vector-like shapes, rounded corners, gentle gradients,
  a very light paper grain, thin warm-brown outlines only where they help.
- Same palette as the reference: sage green, cream, warm wood, pale pink, lavender, soft yellow.
- Keep the little tuft of leaves and one or two tiny flowers at the base of each icon, drawn in the same soft style.
- Square image, 1024 × 1024, transparent background. Each icon centered in its own equal cell with clear empty space.
- No text, no labels, no grid lines, no borders.
```

---

## Profile avatars and covers

Attach `mockups/pixel-raw/icon-sheet.png` as the style reference. Save the results in
`mockups/pixel-raw/profile/` as `avatars.png` and `cover-1.png` … `cover-4.png`.

### Avatars

```
Use the attached image as the exact style reference: same cozy pixel art, pixel size, outline weight, shading and
soft sage, cream, warm wood, pale pink, lavender and soft yellow palette.

Make a 3 x 3 sheet of 9 profile avatars, read left to right, top to bottom. Each is a cute head-and-shoulders
character facing the viewer, friendly and simple, readable at small size:
1 a girl with a bun and a flower, 2 a boy with glasses, 3 a person with curly hair and headphones,
4 a cat, 5 a bunny, 6 a bear cub with a scarf, 7 a fox, 8 a frog with a leaf hat, 9 a panda holding a teacup.

Each sits on the same small tuft of leaves with one or two tiny flowers as the reference icons.
Square 1024 x 1024, fully transparent background, every avatar centred in its own equal cell with the same visual
size and clear space around it. No circles or frames, no text, no grid lines.
```

### Covers (one message per image)

```
Use the attached image as the style reference: the same cozy pixel art, outlines, shading and soft palette.

Make a wide profile cover, 1536 x 1024, a full scene with no transparency. Keep it calm and airy with soft, low
contrast. It will be cropped to about 2:1 from the middle, and a round profile picture covers the bottom centre,
so keep the important details in the middle band and to the sides, and the bottom centre quiet. No people, no
text, no frame.

Scene: <one of the lines below>
```

1. A morning meadow with rolling sage hills, small flowers and a pale sky with soft clouds.
2. A cozy windowsill with plants, a teacup, stacked books and warm light.
3. A quiet night sky in lavender and deep blue over dark hills, with a crescent moon and tiny stars.
4. A pond with lotus flowers and lily pads, soft reflections.

## App logo

Same reference image. The chosen logo (the teacup) is `mockups/pixel-raw/profile/logo.webp` and `logo-transparent.webp`; the app icon
files in `mobile/assets` and the `teacup` habit icon are made from them.

```
Use the attached image as the style reference: the same cozy pixel art, outlines, shading and soft sage, cream,
warm wood, pale pink and lavender palette.

Design an app icon for a calm habit tracker. Make 4 different options on a 2 x 2 sheet:
1 a small sprout with two leaves growing from a pot, 2 a pink lotus, 3 a sprout whose leaves form a check mark,
4 a teacup with a leaf and a tiny sparkle.

Each option is one simple bold object, instantly readable when tiny: few details, chunky pixels, strong silhouette.
Centred on a flat solid background (soft cream or sage), the object filling only the middle 60 percent so nothing
is lost when the icon is cropped to a circle or rounded square. Square, no text, no letters, no frame, no rounded
corners drawn in the image.
```

After picking one: `Make option <n> alone as a 1024 x 1024 image, same design, flat background.` and then
`Now the same object alone on a fully transparent background.` (Android needs the two layers apart.)
