// One 4 × 2 transparent atlas. The last three cells are used by beginCare().
function icon(i){
  const column=(i%4)*100/3, row=Math.floor(i/4)*100
  return '<span aria-hidden="true" class="product" style="--col:'+column+'%;--row:'+row+'%"></span>'
}
;['vac','pin','loop','blade'].forEach((id,i)=>$(id).insertAdjacentHTML('afterbegin',icon(i)))
