// Both sides of the Wasm boundary are generated from this schema. Append to ordered
// lists rather than reusing a shipped ID. Increment version for save-layout changes.
export const version=1
export const fields=`
  VERSION MODE SEED DATE DAY SITE PHASE RANK XP CASH REPUTATION SITES
  PARANORMAL GOAL CLOCK ELAPSED ARRIVALS SERVED SALES COSTS LOST REFUNDS TIPS
  STREAK BEST_STREAK SCANS STOCKED TIDIED CARDS PRINTED ALERTS ORDERS
  WAGES BONUS PROFIT OVERHEAD PASSIVE RECORD CHALLENGE TROPHY LAST_RANK
  SHOPPER SERIAL PATIENCE MAX_WAIT GREETING FAREWELL LINES METHOD TENDER
  TOTAL TAX SUBTOTAL CHANGE GIVEN ACCEPTED PAID DISCOUNT RATE PROBLEM RESPONSE
  AGE CARD_EXPIRED VIEW_ID VERIFIED RESTRICTED PUMP GALLONS FUEL LOTTO
  PENNIES RECEIPT SPEND DATE_LINE ANGER NEW_PHOTO PRICE_LOCK
  INCIDENT INCIDENT_TIME KNOCKS TRASH SPILL STORM WEATHER BLACKOUT OUTAGE
  BREAKDOWN SHORTAGE RIVAL FLAGGED CAMERA GHOST_TIME AI_TICKS ASSIST_SALES
  SELECTED STOCK_TASK STOCK_STAGE BOX_ID BOX_QTY DEPARTMENT
  MACHINE PROCESS PROCESS_TIME PROGRESS READY_TIME NEXT_A NEXT_B
  LAST_SKU LAST_QTY LAST_PRICE LAST_BONUS LAST_SALE LAST_TIP LAST_CHANGE
  PERFECT STARS FAILURES INCOME_SHIFT AID TIME_OF_DAY TONIGHT NEW_RECORD
  LANE LANE_PRICE LANE_STAGE LANE_SALES DRIVE DRIVE_PRICE WINDOW_STAGE WINDOW_TIME WINDOW_SALES
  ZONE UI PAUSE LEFT REACH TURN HEIGHT MOVE SEATED VOLUME QUIET STATION
  SIGNAL CONTROL ARMS PHOTOS MEDALS BRISK COACH LESSON BASKET
  SOUND NOTE REV DIRTY LOOKUP CODE SAMPLE RACK
`.trim().split(/\s+/)
export const orderFields=['SKU','AMOUNT','SCANNED','BAGGED','COOKED','CENTS','DRAWER']
export const localFields=`
  OWNED VISITED UPGRADES STAFF UNIFORM DECOR CONTRACT TERMS PUMPS PRICE_GAS
  LABEL LABEL_NAME LABEL_COLOR REVENUE TILL QUALITY OPENED SURPLUS
  LAST_DAY RESERVE SHELF_LIMIT FIXTURES FLOOR AISLE_THEME
`.trim().split(/\s+/)
export const stockFields=['SHELF','BACK','EXPIRES','PRICE','PROMO','SHIPPED','SOLD','FOUND','ANCHOR']
export const phases=['closed','open','receipt','close','report','empty']
export const methods=['cash','card','coins']
export const modes=['career','cashier','night','sandbox','rush','stock','gas','hardcore','asmr','chaos','daily','horror','training']
export const actions=`
  open close next start scan bag id check reject respond tap cash denom undo clear
  give print pennies prepare stop pump lotto fix mop trash inspect feed
  select order unpack stock discard price promo upgrade hire uniform decor
  fuelprice install contract buy visit label serve kiosk incident setup lesson
  panel home settings pause teleport rotate recover paranormal switchcash
  stocktake box pickup shelve cook alert refresh endday remodel layout lookup rack basket
`.trim().split(/\s+/)
export const cues=`none beep bag drawer tap coin print door cup mop crate fry buzz glass thud
  pennies oven slush spook power traffic trash till splash`.split(/\s+/)
// Sounds the browser makes from arithmetic at start-up instead of a file.
export const tones='chime chord bell plink stamp shutter voice grumble whoosh dial step thunder'.split(' ')
export const goals=['line','brisk','streak','tips','scans','stock','tidy']
export const notes={
  none:'',sample:'Staff sample collected',open:'Open for business',close:'Shift complete',newshift:'Ready to open',
  scan:'Item scanned',bag:'In the bag',twice:'Already scanned',needscan:'Scan it first',bagged:'Already bagged',
  needbag:'Bag every item before payment',needid:'Check their ID first',reject:'Restricted item removed',
  invalid:'That ID is not valid',verified:'Age verified',view:'Check age and expiration',answer:'Handle the customer request first',
  yes:'Request approved',no:'Request declined',safe:'Suspicious item recovered',deny:'Not this time',
  return:'Refund issued',prep:'Prepare this item first',start:'Machine running',ready:'Ready to collect',burnt:'Overdone. Try another one.',
  early:'Wait for the green zone',paused:'Paused',card:'Card approved',cash:'Drawer open',paid:'Payment received',
  wrong:'Check the payment method',change:'Count out the exact change',over:'Too much change',count:'Change counted',
  coin:'Pennies counted',nochange:'Take the cash first',receipt:'Receipt printed',thanks:'Thanks for shopping!',
  pump:'Pump authorized',badpump:'Wrong pump',needfuel:'Authorize the requested pump',ticket:'Ticket printed',
  needticket:'Print the lottery ticket',fix:'Back in service',blocked:'Resolve the incident first',spill:'Floor cleared',
  trash:'Bin emptied',mess:'Clean up and remove stale goods first',clean:'Already clean',stock:'Stocked',max:'Shelf is full',
  select:'Product selected',empty:'No cases in storage',order:'Cases delivered to storage',unpack:'Case open',
  stale:'Discard the expired batch first',discard:'Stale batch discarded',fresh:'Nothing has expired',
  poor:'Insufficient funds',soldout:'Unavailable from the supplier today',price:'Price updated',promo:'Promotion updated',
  upgrade:'Upgrade installed',staff:'Roster updated',uniform:'New uniform issued',decor:'Decor updated',
  fuel:'Fuel price set',install:'Pump installed',deal:'Supplier deal signed',nodeal:'Offer refused. Try a smaller discount.',
  buy:'New store acquired',visit:'Location changed',label:'Private label launched',owner:'Ownership required',
  later:'Available between shifts',rank:'Earn the next promotion first',already:'Already installed',locked:'Unlock this department first',
  goal:'Finish the shift objective first',wait:'Finish this customer first',on:'Setting changed',use:'Use the matching machine',
  noorder:'No active order',late:'Customer walked out',bonus:'Perfect service',kiosk:'Kiosk sale complete',
  fixed:'Incident resolved',knock:'Something knocks back',idfail:'Bad call. Check the date on the ID.',
  free:'No charge',missing:'Select a product',stockgoal:'Stocking target reached',short:'Only half the order arrived',
  selectcase:'Unpack a case first',day:'Store closed',report:'End of shift',decline:'Switch to cash or restart the router',
  drawer:'No more of that denomination',range:'Outside the permitted range',newday:'Next shift ready',camera:'Camera changed',
  frozen:'The product needs a cold shelf',online:'Card reader online',timed:'Time is up',stuck:'Reset the scanner first',
  clock:'Put your sign up to start',service:'Side order complete',finished:'Ready to close',shelf:'Ready to stock',
  skipped:'Item refused',storage:'Batch sent to storage',sold:'An employee made a sale',counter:'Counter reset',
  aisle:'Aisle plan changed',room:'No room in the stockroom',small:'Try a smaller delivery',nomore:'No more stock here',
  running:'Collect the current item first',target:'Wrong shelf',tools:'Equipment ready',stop:'Stopped',
  sorry:'This sale is already paid',power:'Restore power to continue',denyid:'That ID is valid. Approve it to continue.',
  till:'Not enough cash in this drawer',fail:'Could not complete this action',weather:'Weather changed',
  retry:'Reorganized the counter',cleaning:'Mop again to finish',needcamera:'Check the security monitor first',
  noevent:'No open incident',train:'Finish the lesson',more:'New shoppers arrived',nodue:'No change due',
  stowed:'Parked in the basket',unloaded:'Returned to the belt',
  windowbag:'Bag ready at the window',weight:'Weight verified',served:'Drive-through sale complete',
  release:'Move the item to a matching shelf',catalog:'Stockroom updated',lottery:'Verify age for the lottery first',
  lesson:'On to the next lesson',handback:'Back in the drawer'
}
export const denominations=[2000,1000,500,100,25,10,5,1]
export const hits = [
  'none','pos','panel','id','bag','stock','scanner','drawer','manage','print','card','lotto',
  'coffee','fountain','slush','roller','oven','cooler','freezer','camera','mop','basket','kiosk',
  'fuel','trash','box','sign','cash','ticket','receipt','valve','breaker','router','spill','menu',
  'exit','shelf','restock','pump','window','knock','cameraPoster','person','settings','safe','change',
  'handScanner','terminal','recycle','drip','keyboard','cardSlot','bagRack','door','cart','lights','animal','yes','no','pin','lift','radio'
]
export const zones=['Register','Aisles','Coolers','Stockroom','Kitchen','Forecourt','Security','Kiosk','Cleaning','Freezer','Drive-through']

// What the coach can demonstrate. Blood picks one from the state of the store
// and draws the motion. content/lessons.mjs holds the words for each of them.
export const prompts=[
  'none','start','sign','scan','bag','swipe','cash','count','give','coins','receipt','showId','judge','decide',
  'camera','next','travel','mop','unpack','stock','prepare','wait','collect','fix','lotto','fuel','finish','close','done','trash','solo','fit','fitted','reach'
]
// Training is one scripted shift. Each stage ends when its job is really done.
export const lessons=['welcome','fit','reach','sign','card','change','age','mop','stock','solo','close','done']
