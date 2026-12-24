// Each row is a family of retail SKUs. Prices and costs are in cents, mass in grams.
// Artwork uses a common die-cut template for each shape, with its own wordmark and mascot.
export const departments = [
  'Candy', 'Chips', 'Energy', 'Soda', 'Bottles', 'Freezer', 'Deli', 'Coffee',
  'Hot food', 'Household', 'Auto', 'Electronics', 'Seasonal', 'Mystery', 'Collectibles',
  'Fountain', 'Slush', 'Over 21'
]
export const shapes = ['can','bottle','box','pouch','bar','cup','tray','carton','jar','cone','tube','jug']
export const stations = ['Shelf','Cooler','Freezer','Coffee','Fountain','Slush','Roller','Microwave']
export const families = [
  // brand, department, shape, station, price, cost, life (shifts), mass, primary, ink, graphic, pitch, variants
  ['Gravebolt',2,'can',1,329,151,95,477,'#211a36','#ccff38','bolt','Sleep when the rent is paid.',
    'Live Wire|Static Apple|Black Cherryout|Blue Voltage|Peach Surge|Panic Mango|Circuit Breaker|Lime Overtime|Aftershock|Grape Mistake'],
  ['Ruckus',1,'pouch',0,249,106,21,91,'#f13926','#ffd43f','raccoon','Too loud for a quiet room.',
    'Parking Lot BBQ|Sea Salt & Regret|Sour Scream|Dill With It|Spicy Alibi|Windshield Ranch|Bodega Cheddar|Corn on the Run|Fire Drill|Plain Suspicious'],
  ['Moonmilk',4,'carton',1,269,151,4,478,'#6e59c9','#fff0b2','moon','Pasteurized under supervision of the moon.',
    'Midnight Vanilla|Nebula Berry|Eclipse Chocolate|Banana Phase|Lunar Latte|Peach Crater|Cosmic Melon|Sugar Star|Zero G Oat|Astro Almond'],
  ['Drip Shift',7,'cup',3,199,48,12,362,'#b71930','#fff1cf','drop','Your second job in a cup.',
    'Midnight Roast|Break Room Black|Night Audit|Overdue Latte|Daybreak Decaf|Sunday Hazelnut|Triple Dare|Caramel Coma|French Exit|Mocha Motel'],
  ['Curbside',3,'can',1,149,61,65,366,'#d8182d','#fff5d8','star','A cola with street parking.',
    'Classic Cola|Vanilla Lane|Cherry Stop|No Brakes|Lemon Light|Root Beer Run|Diet Detour|Exit Orange|Grape Route|Float Home'],
  ['Doom Bar',0,'bar',0,159,67,46,57,'#462032','#ffcc47','skull','Death by chocolate. Eventually.',
    'Milk Chocolate|Salted Doom|Hazelnot|Dark Matter|Peanut Crunch|Caramel Trap|Mint Condition|White Riot|Cookie Crypt|Almond Hour'],
  ['Gator Tears',4,'bottle',1,235,109,54,604,'#138e88','#f6f76a','drop','For winning, losing, and standing around.',
    'Swamp Lime|Bayou Blue|Citrus Blitz|Orange Ouch|Cactus Pear|Poolside Melon|Fruit Punch|Lemon Lift|Kiwi Quench|Pineapple Splash'],
  ['Cold Case',5,'box',2,579,292,30,352,'#1c5794','#e0ffff','snow','Heat for four minutes. Question for years.',
    'Pepperoni Files|Deep Dish Doe|Fish Stick Mystery|Gravy Evidence|Pasta Witness|Broccoli Motive|Chili Conspiracy|Exhibit Mac|Lasagna Alias|Pierogi Report'],
  ['Bread Ahead',6,'tray',1,499,274,3,254,'#de8220','#fff4c1','star','The triangle is a flavor enhancer.',
    'Ham Radio|Turkey Club|Egg Pending|Tuna Melt|BLT Plus|Stacked Swiss|Salami Slam|Garden Club|Chicken Little|Roast Beef Deluxe'],
  ['Long Odds',8,'tray',6,275,82,3,154,'#f9b926','#a02127','dog','The roller stops for nobody.',
    'House Frank|Double Dog|Ballpark Onion|Cheese Leak|Kraut Route|Hot Link|Chili Champion|Mustard Mile|Smoky Jack|Vegan Longshot'],
  ['Heat Ticket',8,'box',7,395,181,5,236,'#f15a2c','#fff3b8','flame','Our ovens go up to eleven.',
    'Bean Burrito|Mac Brick|Pizza Sleeve|Rice Bowl|Chicken Pocket|Cheese Lava|Beef Melt|Meatball Case|Pot Pie|Breakfast Wrap'],
  ['Fizzical',15,'cup',4,169,39,31,530,'#1798ba','#fff0ac','bolt','The bubbles do the heavy lifting.',
    'Cherry Lime|Cola Rush|Orange Float|Root Root|Cream Meteor|Sparkling Plum|Lime Light|Purple Fizz|Star Soda|Tropical Static'],
  ['Brain Drift',16,'cup',5,239,54,29,445,'#3b65de','#ffabbf','snow','A short vacation from thinking.',
    'Blue Razz|Cherry Freeze|Mango Slide|Lime Glacier|Pink Lemonade|Pineapple Hail|Grape Flurry|Frozen Peach|Tiger Ice|Cotton Candy'],
  ['Final Notice',17,'can',1,475,242,60,475,'#8d2931','#ffd777','moon','Hard cider. Softer decisions. 21+',
    'Dry Apple|Pear Cellar|Berry Brut|Midnight Plum|Wild Cherry|Honey Crisp|Ginger Snap|Peach Orchard|Cranberry Oak|Toasted Spice'],
  ['Spare Pair',9,'box',0,439,190,180,246,'#e98298','#47224b','star','If you have to ask, we have it.',
    'Trash Bags|Sponges|Pocket Tissues|Soap Twins|Paper Towels|Lint Rollers|Toothbrush Kit|Travel Wipes|Rubber Gloves|Clothes Pins'],
  ['Pit Panic',10,'jug',0,729,419,365,1140,'#343948','#ffd72f','bolt','A dashboard light is a suggestion.',
    'Motor Oil|Blue Washer|Glass Cleaner|Bug Remover|Tire Shine|Pink Coolant|Wax Polish|Degreaser|Road Salt|Brake Fluid'],
  ['One Percent',11,'box',0,1199,493,365,119,'#228577','#e7ff63','plug','Lasts until you find your good one.',
    'Car Charger|Wired Buds|USB Cable|Travel Plug|Button Cells|Tiny Radio|Pocket Torch|AA Pack|Mini Fan|Cable Splitter'],
  ['Out of Season',12,'pouch',0,399,209,45,193,'#397455','#ffcf8b','star','The holiday aisle has no calendar.',
    'Pastel Eggs|Rainy Day Socks|Beach Umbrella Gum|Flag Taffy|Autumn Spice|Ghost Marshmallows|Winter Mints|Holiday Bells|Snowman Cookies|New Year Confetti'],
  ['Probably',13,'box',0,549,199,12,312,'#3b3052','#fce274','mystery','Absolutely contains something.',
    'Box No. 9|Unclaimed Lunch|Discontinued Flavor|Left Sock|Lucky Dip|Alien Battery|Forbidden Cereal|Pocket Weather|Secret Recipe|Vault Sample'],
  ['Lot Legends',14,'box',0,899,355,365,156,'#d74d80','#fff39c','raccoon','Collect them all before they collect you.',
    'Trash King|Clerk of Doom|Tiny Mart|Shift Captain|Pump Ghost|Coupon Queen|Ice Bandit|Fry Guy|Lucky Earl|Chrome Drip'],
  ['Jaw Traffic',0,'pouch',0,209,87,44,118,'#7d35b0','#ffed46','mystery','Gummies with right of way.',
    'Sour Cones|Crosswalk Worms|Peach Tires|Green Lights|Red Lights|Cola Licorice|Fizzy Berries|Chewy Cherries|Citrus Squares|Grape Jam'],
  ['Fingerprints',0,'bar',0,189,79,39,55,'#15537b','#ffdd59','star','Leaves evidence on your steering wheel.',
    'Peanut Wafer|Cocoa Swirl|Salted Pretzel|Almond Brittle|Vanilla Stack|Caramel Ripple|Coffee Crisp|Fudge Bar|Maple Crunch|Cashew Collision'],
  ['Crumb County',1,'tube',0,349,173,34,174,'#df7121','#fff4bc','dog','Every chip is technically a resident.',
    'Salt Flats|Onion Ridge|Ranch Valley|Paprika Park|Pizza Plain|Jalapeño Junction|Garlic Grove|BBQ Bay|Hot Honey Hill|Pickle Point'],
  ['Pocket Gravel',1,'pouch',0,289,136,51,142,'#92542d','#ffedbb','mountain','Great on a hike or a fire escape.',
    'Trail Mix|Cocoa Cashews|Salty Peanuts|Honey Almonds|Chili Corn|Banana Chips|Toasted Seeds|Pecan Crunch|Smoked Beans|Cranberry Blend'],
  ['Heart Tax',2,'can',1,359,164,80,362,'#ed2b6a','#fffacf','bolt','Now with a deductible.',
    'Berry Blast|Kiwi Charge|Mango Bailout|Orange Debt|Glitch Grape|Raspberry Audit|Lemon Levy|Cola Coin|Passionfruit Plus|Pure Interest'],
  ['Brake Juice',3,'bottle',1,219,93,70,498,'#1e723d','#e6ff61','flame','Stop when the bottle is empty.',
    'Electric Lime|Wild Orange|Traffic Punch|Pine Crush|Cherry Cream|Cream Soda|Grape Fizz|Pear Pop|Lemon Soda|Citrus Peel'],
  ['Tap Summit',4,'bottle',1,139,38,130,515,'#2279af','#e2fffd','mountain','Bottled somewhere above sea level.',
    'Still Water|Bubbles|Lemon|Mint|Grapefruit|Cucumber|Berry Mist|Coconut|Peach|Alpine Lime'],
  ['Frost Bite',5,'carton',2,469,220,18,367,'#3b84cd','#ffdfdc','snow','Ice cream with a grudge.',
    'Cherry Chip|Mint Snap|Cookie Teeth|Vanilla Chill|Pecan Frost|Peach Sorbet|Double Cocoa|Rocky Road|Caramel Snow|Coffee Crunch'],
  ['Soup Loop',6,'jar',1,375,199,4,362,'#cb3518','#ffeca6','drop','Back by popular reheating.',
    'Tomato Basil|Minestrone|Noodle Soup|Potato Leek|Chili Beans|Corn Chowder|Onion Broth|Mushroom|Chicken Rice|Lentil Love'],
  ['Grindhouse',7,'cup',3,309,78,14,468,'#422125','#f1ae79','skull','Our light roast can see in the dark.',
    'Blackout|Cold Brew|Maple Roast|Mocha Foam|Dark Espresso|Salted Caramel|Spice Cream|Oat Latte|Dirty Chai|Iced Vanilla'],
  ['Squeaky Alibi',9,'bottle',0,459,223,180,462,'#07aab4','#f3ffbc','drop','We remove everything but suspicion.',
    'Tile Spray|Dish Soap|Hand Wash|Fabric Rinse|Mirror Mist|Carpet Care|Shower Gel|Lemon Scrub|Floor Cleaner|Soft Shampoo'],
  ['Exit 66',10,'box',0,675,314,365,302,'#273447','#ffe0a1','mountain','One more exit. Probably.',
    'Road Flares|Tire Gauge|Wiper Cloth|Air Freshener|Fuses|Bulb Kit|Ice Scraper|Duct Tape|Jumper Leads|Valve Caps'],
  ['Pocket Pilot',11,'box',0,899,375,360,101,'#4c57a6','#f8f5ca','plug','Comes with instructions for a different model.',
    'USB Light|Mini Speaker|Watch Battery|Solar Charm|Screen Wipes|Power Bank|Phone Stand|Travel Mouse|Earplugs|FM Adapter'],
  ['Moth Club',14,'pouch',0,559,220,250,54,'#2d3741','#efabff','moon','Members get access to the good lamps.',
    'Sticker Pack|Enamel Pin|Foil Card|Glow Keychain|Velvet Patch|Badge Set|Tiny Poster|Mini Comic|Gold Token|Secret Map'],
  ['Night Float',17,'bottle',1,529,263,90,543,'#165448','#fbd384','moon','An adult beverage with a bedtime. 21+',
    'Amber Ale|Dark Lager|Hazy IPA|Pale Ale|Honeysuckle|Stout|Wheat Beer|Red Ale|Citrus Lager|Summer Pilsner'],
  ['Static Snacks',13,'pouch',0,429,178,24,161,'#8861cc','#c8ff36','mystery','Turn the bag until the signal improves.',
    'Channel Zero|Lost Remote|Late Signal|Neon Snow|Secret Test|Silent Crunch|Cable Ghost|Spooky Mix|Blank Tape|Midnight Ad']
]
export const products = families.flatMap(([brand,dept,shape,station,base,wholesale,life,grams,baseColor,ink,graphic,pitch,names], family) =>
  names.split('|').map((flavor,variant) => {
    const id=family*10+variant
    const price=base + [0,10,30,0,20,50,10,40,0,60][variant]
    const cost=wholesale+Math.floor((price-base)*.57)
    return {id, brand, flavor, name:brand+' '+flavor, dept, family, variant, shape, station, price,cost,
      life, grams:grams+variant*3, popularity:45+(id*19+family*21)%55, availability:74+(id*17+9)%26,
      season:dept===12?Math.min(3,Math.floor(variant/2)):((family+variant*3)%4),
      age:dept===17?21:0, baseColor, ink, graphic,pitch, barcode:String(871400000000+id)}
  }))
