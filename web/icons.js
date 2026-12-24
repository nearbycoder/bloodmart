// Line symbols on the work apron and the store site.
const strokes={
  phone:'M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2M11 18.5h2',
  play:'M6 3.7 21 12 6 20.3Z',
  pause:'M5 3h5v18H5zM14 3h5v18h-5z',
  close:'M5 5l14 14M19 5 5 19',
  back:'M20 12H4m7-7-7 7 7 7',
  prev:'M15 4 7 12l8 8',
  next:'M9 4l8 8-8 8',
  right:'M4 12h16m-7-7 7 7-7 7',
  down:'M12 3v18m-7-7 7 7 7-7',
  upRight:'M5 19 19 5M6 5h13v13',
  box:'M2 7l10-5 10 5v11l-10 5-10-5zm0 0 10 5 10-5M12 12v11M7 4.5l10 5V14',
  book:'M5 3h15v18H5C2.5 21 2.5 17 5 17h15M3 19V5a2 2 0 0 1 2-2M8 7h8M8 11h5',
  monitor:'M3 3h18a1 1 0 0 1 1 1v12H2V4a1 1 0 0 1 1-1M12 16v5m-5 0h10',
  vr:'M2 9Q2 5 6 5h12q4 0 4 4v7q0 3-3 3h-3l-3-4h-2l-3 4H5q-3 0-3-3ZM7 11h.1M17 11h.1',
  pin:'M19.5 10c0 5-7.5 12-7.5 12S4.5 15 4.5 10a7.5 7.5 0 0 1 15 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  person:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2Z',
  register:'M3 16h18v5H3zM4 16l2-8h12l2 8M7 8V3h10v5M10 12h.5m3 0h.5',
  chart:'M3 3v18h18M6 15l5-6 3 3 7-8M15 4h6v6',
  star:'M12 2l3 6.5L22 10l-5 5 .8 7-5.8-3.5L6 22l1-7-5-5 7-1.5Z',
  cup:'M5 7l2 15h10l2-15M3 7h18L19 3H5zM6 11h12M7 17h10',
  pump:'M4 21V4q0-2 2-2h7q2 0 2 2v17M2 21h15M7 6h5v4H7zM15 13h2q1 0 1 1v3q0 2 2 2t2-2V8l-4-4M22 10h-2V7',
  camera:'M3 11l12-8 7 8-13 7ZM11 17v4h-8m0-2v4M17 15l3 3',
  broom:'m13 11 8-9M8 11l5 5m-9 3 4-3m13 0-6 6-13-1c3-4 2-8 8-12l10 8',
  bolt:'M14 1 3 14h8l-1 9 11-13h-8Z',
  map:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3ZM9 2v17m6-14v17',
  paint:'M3 3h15v6H3zM18 6h3v6l-10 2v3m-2 0h4v5H9z',
  tag:'M3 3h9l10 10-9 9L3 12ZM8 7v1h1V7z',
  clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 6v6l4 2',
  sliders:'M3 6h4m4 0h10M3 12h11m4 0h3M3 18h4m4 0h10M7 4h4v4H7zM14 10h4v4h-4zM7 16h4v4H7z',
  scan:'M3 8V4h5M16 4h5v4M3 16v4h5m8 0h5v-4M7 9v6m3-6v6m4-6v6m3-6v6',
  check:'M3 12l6 6L21 6',
  bag:'M3 8h18l-1 14H4ZM8 11V6a4 4 0 0 1 8 0v5',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9 9a3 3 0 1 1 4 2.8q-1 .2-1 2.2M12 17h.1',
  menu:'M3 5h18M3 12h18M3 19h18',
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  sound:'M3 8h4l6-5v18l-6-5H3zM17 8q4 4 0 8m2-12q7 8 0 16',
  muted:'M3 8h4l6-5v18l-6-5H3zM17 9l5 6m0-6-5 6',
  fullscreen:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 7h.1M12 11v6',
  reset:'M3 12a9 9 0 1 0 2-6L3 8m0-6v6h6',
  wallet:'M20 9V6H6a2 2 0 0 1 0-4h11v4M4 4v14q0 2 2 2h14v-4m-5-6h7v6h-7q-3-3 0-6Z',
  rotate:'M3 12a9 9 0 1 1 2 6M3 6v6h6M12 8v8M8 12h8'
}
export function icon(name){
  const path=strokes[name]
  if(!path)return ''
  const fill=['play','pause','star','bolt'].includes(name)
  return '<svg class="icon i-'+name+'" aria-hidden="true" viewBox="0 0 24 24" fill="'+(fill?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(fill?1.25:2)+'" stroke-linejoin="round" stroke-linecap="round"><path d="'+path+'"/></svg>'
}
export function decorate(root=document){
  for(const el of root.querySelectorAll('[data-icon]'))el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon))
}
