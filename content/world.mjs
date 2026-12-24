// All monetary amounts are integer cents. The last two columns weight visits and local trouble.
export const locations = [
  // Name, town, description, cost, rent, price index, footfall, pumps, walls, trim, plan, visitors, local event
  ['Maple & Third','Bellwether, OH','A sleepy corner, a blinking sign and a bus that never quite leaves.',25000,680,100,100,0,'#cb4541','#e9ae58',[10,10,2,0],[0,2,3,4,5,11],'spill'],
  ['Haystack Fuel','Oatsville, IA','Farm trucks want fuel before dawn. Delivery drivers get lost in the corn.',36000,525,97,88,2,'#437261','#f8b850',[12,9,2,1],[15,22,3,8,2,22],'shortage'],
  ['Neon Junction','South Loop, IL','Fast lunches, expensive rent and a queue that wraps around the block.',67500,1450,122,152,0,'#535596','#ef618a',[9,12,2,2],[1,9,12,20,13,14],'rush'],
  ['Mile Marker 88','Hollow Bend, MO','The diesel pumps never sleep. Neither do the people ordering coffee.',52000,955,107,136,4,'#943d35','#fbd756',[14,11,3,0],[15,0,15,8,18,16],'weather'],
  ['Sunburn Sundries','Pelican Key, FL','Ocean view, salty floors, and frozen drinks that disappear by the gallon.',58000,1150,118,124,1,'#218b95','#ff9c78',[13,10,2,3],[9,19,14,21,22,13],'cooler'],
  ['Last Chance','Splinter, WV','The roof leaks, the register sticks, and you can buy the whole place for a song.',29000,440,89,85,1,'#876342','#c8ad70',[9,9,1,1],[11,7,10,6,12,3],'scanner'],
  ['The Velvet Basket','Glass Row, NY','Boutique prices for artisanal instant noodles. The critics are watching.',92500,1880,147,115,0,'#235448','#e7c171',[12,12,3,2],[17,1,13,9,5,21],'mystery'],
  ['Over Easy 24','Waffle Flats, TX','Booths out back. Coffee out front. Keep the rollers turning.',71500,1350,116,145,3,'#bc4147','#88d3c7',[15,10,2,3],[16,15,0,8,17,16],'inspection'],
  ['Gate B Minus','Crane International, GA','Last call for boarding. Everyone needs a cable and nobody has time.',87500,1710,138,159,0,'#285471','#f69737',[14,9,3,1],[1,2,14,20,12,9],'internet'],
  ['AutoMart 3000','Tomorrow Park, WA','The kiosks do the talking. You fix the kiosks.',110000,1590,130,165,2,'#58438c','#5bf0e1',[13,13,3,3],[20,14,11,7,23,9],'power'],
  ['Mirage Motors','Dry Creek, NV','A long hot road to nowhere. Charge by the gallon and stock the cold case.',77000,890,128,91,4,'#b75830','#ffd171',[12,11,2,0],[15,22,18,8,23,11],'animal'],
  ['Exit Zero','County Unknown','No address. No signal. Flat ground as far as the eye can see.',125000,2450,162,119,1,'#413a60','#c4e897',[11,13,2,2],[11,23,7,6,10,13],'rival']
].map(([name,town,description,cost,rent,index,traffic,pumps,color,accent,plan,crowd,local],id)=>
  ({id,name,town,description,cost,rent,index,traffic,pumps,color,accent,plan,crowd,local}))

export const modes = [
  ['Career','Earn your name tag','Work your way from cashier to owner of a twelve-store chain.',6,100,0],
  ['Cashier Simulator','Stay at the till','Skip the chores. Take payments, count change and handle returns.',10,124,0],
  ['Night Shift','Keep the coffee on','Eight late arrivals, odd requests and double the incidents.',8,115,0],
  ['Sandbox','Make it yours','Unlimited funds and every location. Build, decorate and try out the equipment.',0,200,0],
  ['Rush Hour','Beat the clock','Serve as many customers as you can before the two-minute buzzer.',0,75,120],
  ['Stocking Simulator','A home for every can','Unpack deliveries and fill empty shelves, coolers and freezers.',12,0,0],
  ['Gas Station Manager','Own the forecourt','Set fuel prices and authorize the right pumps between sales.',8,112,0],
  ['Hardcore Retail','Every penny counts','Limited cash, thin margins, strict scanning and very short tempers.',10,65,0],
  ['ASMR','Leave the clock off','Quiet customers, no incidents. Scan, sort, mop or restock at your pace.',0,0,0],
  ['Chaos','A mess a minute','Trouble at every handoff. Each wave adds more customers.',9,92,0],
  ['Daily Shift','One date, one challenge','The same store, challenge and seed for everyone each UTC day.',7,96,0],
  ['Retail Horror','Check the mirrors','Optional supernatural shift. Cold spots, strange noises and an extra customer.',8,109,0],
  ['Training','Learn it by hand','Five minutes with a patient line. Scan, bag, count change, check an ID, mop, stock and make a coffee.',4,0,0]
].map(([name,tag,description,goal,patience,seconds],id)=>({id,name,tag,description,goal,patience,seconds}))

export const careers = [
  ['Cashier',0,725],['Senior Clerk',80,925],['Night Shift Supervisor',185,1250],
  ['Assistant Manager',320,1675],['Store Manager',490,2075],['Store Owner',600,0],
  ['Regional Manager',975,0],['Convenience Store Mogul',1550,0]
].map(([name,xp,wage],id)=>({id,name,xp,wage}))

export const events = [
  ['spill','Splash zone','A slush has escaped. Mop the puddle before anyone skates through it.','Mop floor','An innocent floor has its dignity back.'],
  ['power','Lights out','The sign ate another fuse. Reset the breaker to power up the store.','Reset breaker','The lights are on. Nobody got a raise.'],
  ['cooler','Hot fridge','The display reads SOUP. Repair it before your cold stock goes bad.','Repair fridge','The milk can relax.'],
  ['scanner','Scanner jam','A price tag is stuck to the glass. Clean it before the next scan.','Clean glass','Beep service restored.'],
  ['rush','Tour bus','Everyone on the bus needs snacks. Clear two extra orders.','Open lane','Your line now has its own zip code.'],
  ['shortage','Short shipment','The supplier left half the cases at a bowling alley. Fewer items will arrive.','Accept manifest','Accounting has been notified. Accounting is a pigeon.'],
  ['weather','Severe weather','Rain is coming in sideways. Put down the entrance mat.','Lay mat','Liability has left the building.'],
  ['animal','Unusual animal','Deputy Crumbs has seized the register. His only demand is a bag of Ruckus.','Offer a snack','A peaceful transfer of power.'],
  ['promo','Sale stampede','An old flyer promised a storewide discount. Honor it for this order.','Apply 15% off','The printer has lost flyer privileges.'],
  ['internet','Offline','The card reader is searching for meaning. Restart the router or take cash.','Restart router','The information highway is open.'],
  ['mystery','Mystery shopper','A stranger is taking notes on your manners. Offer to bag the purchase.','Greet warmly','One star for eye contact. Four for the bag.'],
  ['rival','A challenger opens','The new shop across the road is giving away air. Price-match or lose demand.','Match prices','Competition has been reduced to a rounding error.'],
  ['inspection','Health check','Empty the bin, clean the floor and dispose of stale food before signing.','Sign report','Certified safe for the next ten minutes.'],
  ['ghost','Aisle thirteen','Something is buying the same can for the third time. Check camera 3.','Check feed 3','The can was empty. The receipt was dated tomorrow.'],
  ['visitor','The regular','The freezer is knocking from inside. Knock back three times.','Knock back','Something knocks four times.'],
  ['leak','Cola geyser','The fountain is spraying three flavors of carpet stain. Shut the valve.','Shut valve','A less sticky future begins.'],
  ['trash','Overflow','Last shift packed the bin like a suitcase. Take out the garbage.','Empty trash','One bag down. A lifetime to go.']
].map(([key,name,description,action,result],id)=>({id,key,name,description,action,result,paranormal:['ghost','visitor'].includes(key)}))

// One of these colours each night after the first. Order is saved.
export const nights = [
  ['quiet','Quiet night','Nothing on the calendar. Enjoy it.'],
  ['payday','Payday','Everyone is buying extra, and tipping double.'],
  ['moon','Full moon','The unusual regulars all had the same idea.'],
  ['storm','Rainstorm','Wet shoes, slick floor. Nobody is in a hurry to leave.'],
  ['bus','Bus breakdown','Two extra customers with a bus to catch. Big tippers.'],
  ['cash','Card network down','Cash only tonight. Count carefully.'],
  ['critters','Raccoon season','Deputy Crumbs has told his friends.'],
  ['coupons','Coupon day','Check the dates. Half of these expired last week.']
].map(([key,name,detail],id)=>({id,key,name,detail}))

export const upgrades = [
  ['Express scanner',4200,'Wider read area and faster assisted swipes.'],
  ['Extra aisle',9600,'A wider store with another aisle and space for six extra units per facing.'],
  ['Cold chain',7800,'Cold stock keeps for three more shifts.'],
  ['Food counter',6500,'Sell fresh roller dogs, hot meals and frozen drinks.'],
  ['Drive-through',14900,'Adds passing orders to your store income.'],
  ['Self-checkout',12500,'Serve an unattended basket every 45 seconds.'],
  ['Collector rack',5100,'Unlock toys, mystery boxes and seasonal stock.'],
  ['Renovation',17500,'New ceiling trim, brighter lighting and a 15% boost to footfall.'],
  ['Smart till',8000,'Highlights the next denomination to return.'],
  ['Solar backup',10800,'Keeps the store running through blackouts.']
].map(([name,cost,effect],id)=>({id,name,cost,effect}))
export const staff = [
  ['Inez','Stocker',1540,'Moves cases from storage to the emptiest shelf.'],
  ['Ron','Custodian',1320,'Mops spills, clears old stock and empties the bin.'],
  ['Kim','Relief clerk',2175,'Takes side orders while you work the till.'],
  ['Bo','Technician',1630,'Fixes broken equipment and restores the power.']
].map(([name,job,pay,effect],id)=>({id,name,job,pay,effect}))
export const uniforms = [
  ['Classic crimson','#ce2638'],['Pump teal','#198480'],['Night ink','#282840'],
  ['Harvest gold','#d38a27'],['Berry shake','#a63b7d'],['Mint condition','#65b78e']
]
export const decorations = [
  ['Original','OPEN 24 HOURS','#ed333d','#ffbf43'],['Autumn','FALL SPECIALS','#d65021','#ffad24'],
  ['Winter','SNOW DAY','#276799','#a1eeff'],['Summer','BEAT THE HEAT','#0f968e','#ffd545'],
  ['Midnight','NIGHT OWLS','#592598','#ff5599'],['Spring','FRESH PICKS','#467c40','#fcb1cb']
]
export const challenges = [
  ['No refunds on time','Serve 7 shoppers',0,7],['Paper trail','Print 5 receipts',1,5],
  ['No loose ends','Complete 3 tidy-ups',2,3],['A full house','Stock 5 items',3,5],
  ['Every cent','Make $40 in sales',4,4000],['Plastic fantastic','Process 3 cards',5,3]
].map(([name,description,stat,target],id)=>({id,name,description,stat,target}))
export const labels = ['House Special','Drip Select','Night Goods','Clerk Club','Exit Zero','Value Vault']
export const equipment = [
  ['Scanner','scan','Checkout'],['Till','drawer','Checkout'],['Price terminal','manage','Office'],
  ['Receipt printer','print','Checkout'],['Card reader','card','Checkout'],['Lucky Lung','lotto','Checkout'],
  ['Drip Shift','coffee','Kitchen'],['Fizzical','fountain','Kitchen'],['Brain Drift','slush','Kitchen'],
  ['Long Odds','roller','Kitchen'],['Heat Ticket','oven','Kitchen'],['Refrigerator','cooler','Stock'],
  ['Freezer','freezer','Stock'],['Security','camera','Office'],['Mop','mop','Cleaning'],
  ['Basket','basket','Checkout'],['Self-checkout','kiosk','Checkout'],['Pumps','fuel','Forecourt'],
  ['Bin','trash','Cleaning'],['Delivery','box','Stock'],['Store sign','sign','Checkout']
].map(([name,key,zone],id)=>({name,key,zone,id}))
