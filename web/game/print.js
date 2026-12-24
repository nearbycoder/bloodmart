// The masters are irregular sheets. These are the actual trim lines in pixels.
// A new family can leave the art unspecified and use the vector house label.
export const cuts=[[0,460,936,1448],[0,482,964,1448],[0,451,926,1448],[0,483,965,1448]]
export function printArea(id) {
  const sheet=Math.floor(id/9),row=Math.floor(id%9/3)
  if(!cuts[sheet])return
  const ys=cuts[sheet]
  return {sheet,box:[id%3*362+3,ys[row]+3,356,ys[row+1]-ys[row]-6]}
}
export function printFace(c,art,p,x,y,w,h,variantInk){
  const region=printArea(p.family)
  if(!region||!art?.[region.sheet])return false
  c.save()
  c.drawImage(art[region.sheet],...region.box,x,y,w,h)
  if(p.variant&&variantInk) {
    c.globalCompositeOperation='color'
    c.globalAlpha=.22+.12*(p.variant%4)
    c.fillStyle=variantInk
    c.fillRect(x,y,w,h)
  }
  c.restore()
  return true
}
