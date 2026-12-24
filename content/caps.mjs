// Row-major legends across the three tactile banks. Index is also the
// position sent by the Blood key switch, plus one (zero is the housing).
export const keyboard=[
  'ID','LOTTO','FUEL','DELI','BOOK',
  '$20','$10','$5','$1','CASH',
  '25¢','10¢','5¢','1¢','CARD',
  'CLEAR','COUNT','GIVE','PRINT','TOTAL'
]
export const keypad=['1','2','3','✕','4','5','6','DEL','7','8','9','SKU','•','0','→','OK']
export const forecourt=['1','2','3','4','5','6','−5¢','GAS','+5¢']
export const operatorKeys=[...keyboard,...keypad,...forecourt]
