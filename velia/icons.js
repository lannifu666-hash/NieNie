// Small product illustrations, with each finish shared across tools.
const samples=[
'<g transform="rotate(32 32 32)"><path d="M25 26V10Q25 1 32 1T39 10V26Z" fill="url(#jade)"/><rect x="24" y="22" width="16" height="10" rx="2" fill="url(#gold)"/><path d="M25 31H39Q34 42 36 49A8 8 0 1 1 28 49Q30 42 25 31Z" fill="url(#glass)" opacity=".84"/><path d="M28 33L30 39M31 32L32 38M35 33L34 41" stroke="#b88029" stroke-width="1.5"/><path d="M27 9V19M27 51L27 55" stroke="white" stroke-width="1.5"/></g>',
'<path d="M4 52L14 39L44 8Q51 2 58 10L60 16L26 47L9 56L24 40L52 13L18 42Z" fill="url(#steel)"/><path d="M27 26L44 9L48 13L30 30ZM34 34L53 15L57 19L37 38Z" fill="#397f78"/>',
'<g transform="rotate(42 32 32)"><ellipse cx="32" cy="51" rx="7" ry="10" fill="none" stroke="#709097" stroke-width="4"/><ellipse cx="32" cy="51" rx="7" ry="10" fill="none" stroke="#effaff" stroke-width="1.4"/><rect x="29" y="22" width="6" height="20" rx="2" fill="url(#steel)"/><rect x="26" y="2" width="12" height="31" rx="5" fill="url(#green)"/><path d="M26 27H38M26 30H38" stroke="#f3d89c"/></g>',
'<g transform="rotate(40 32 32)"><path d="M24 35H40L46 57Q32 61 18 57Z" fill="url(#steel)"/><rect x="21" y="3" width="22" height="40" rx="10" fill="url(#ivory)"/><rect x="25" y="7" width="14" height="28" rx="7" fill="url(#green)"/><circle cx="32" cy="24" r="3" fill="#f2dbad"/></g>',
'<rect x="15" y="20" width="25" height="39" rx="7" fill="url(#green)"/><path d="M23 20V12H15V8H34V13H31V20Z" fill="url(#ivory)"/><path d="M16 34H39V47H16Z" fill="#fff2d9"/>'+[[38,32,10],[47,22,9],[51,36,8],[42,43,6],[36,14,5]].map(([x,y,r])=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="url(#pearl)"/>').join(''),
'<rect x="10" y="22" width="29" height="36" rx="7" fill="url(#glass)"/><path d="M15 28H34V50H15Z" fill="url(#green)"/><rect x="14" y="12" width="21" height="12" rx="3" fill="url(#steel)"/><path d="M38 33L52 12L57 16L42 36Z" fill="url(#ivory)"/><path d="M38 41Q25 58 38 59Q51 58 38 41Z" fill="url(#green)"/>',
'<path d="M4 20Q31 2 60 19L54 49Q44 41 32 56Q17 41 10 49Z" fill="url(#glass)"/><path d="M6 15Q31 0 57 16L51 42Q42 34 30 48Q19 35 10 43Z" fill="url(#ivory)"/><path d="M11 19Q31 7 52 19L48 36Q40 31 30 42Q19 31 13 37Z" fill="#aedcd1" stroke-dasharray="2 3"/>'
]
function icon(i){
 return '<svg aria-hidden="true" viewBox="0 0 64 64" style="stroke:#476867;stroke-width:.9">'+samples[i]+'</svg>'
}
document.body.insertAdjacentHTML('beforeend','<svg width="0" height="0" style="position:absolute;width:0;height:0"><defs>'+Object.entries({
 jade:['#1b9388','#9affea','#44d6bd','#169a86'],gold:['#965823','#fff4c5','#f0cf83','#9b6324'],ivory:['#b2ada1','#fffdf4','#fffefa','#d4c4ad'],green:['#174946','#78c8ba','#398e86','#164a46'],steel:['#56727a','#ecffff','#90a4ad','#324b57'],glass:['#a7d8db','#f7ffff','#b8ded9','#85afbb']
}).map(([name,colors])=>'<linearGradient id="'+name+'">'+colors.map((c,i)=>'<stop offset="'+i/3+'" stop-color="'+c+'"/>').join('')+'</linearGradient>').join('')+'<radialGradient id="pearl" cx="32%" cy="25%" r="78%"><stop stop-color="white"/><stop offset="1" stop-color="#b7dce2"/></radialGradient></defs></svg>')
;['vac','pin','loop','blade'].forEach((id,i)=>$(id).querySelector('svg').outerHTML=icon(i))
