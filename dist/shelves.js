// The owner preview and the hall share the same numbered, double-sided cases.
import {bays} from './levels.js'

export const perTier=9,caseSize=perTier*3,capacity=caseSize*2
export const maxShelf=3000
const alphabet=new Intl.Collator('en',{numeric:true,sensitivity:'base'})
export const byTitle=(a,b)=>alphabet.compare(a.title,b.title)||alphabet.compare(a.code,b.code)||a.id.localeCompare(b.id)
// Short collections sit at eye level. Longer ones fill from the top down.
export const tierFor=(slot,count)=>count<=perTier?1:2-Math.floor(slot/perTier)

// Store the category with an explicit assignment so a GitHub topic change
// cannot put two categories in one case. Hidden books release their places.
export function shelfProblem(reserved,book){
 const {shelf,field,id}=book
 if(shelf===undefined)return
 if(!id.startsWith('repo:')||!field||!Number.isInteger(shelf)||shelf<1||shelf>maxShelf)
  return 'Choose a valid bookshelf and category for a GitHub subject.'
 if(book.hidden)return
 const pair=reserved.get(shelf)
 if(pair&&pair.field!==field)return 'Bookcase '+shelf+' is reserved for '+pair.field+'.'
 if(pair?.books.length>=capacity)return 'Bookcase '+shelf+' is full.'
}
export function reserveShelf(reserved,book){
 const problem=shelfProblem(reserved,book)
 const {shelf,field}=book
 if(problem||shelf===undefined||book.hidden)return problem
 const pair=reserved.get(shelf)
 if(pair)pair.books.push(book)
 else reserved.set(shelf,{field,books:[book]})
}

export function planShelves(books,assets){
 const groups=new Map(),reserved=new Map(),names=new Set(assets.map(a=>a.field))
 for(const book of books){
  if(book.hidden)continue
  names.add(book.field)
  if(!book.source)continue
  if(!groups.has(book.field))groups.set(book.field,{automatic:[],pairs:[]})
  // A malformed hand-edited catalog must never lose a book or allocate
  // an unbounded number of rooms.
  if(book.shelf===undefined||reserveShelf(reserved,book))groups.get(book.field).automatic.push(book)
 }
 const sections=[]
 let next=1
 function pair(field,items,number){
  if(!number){
   while(sections[next-1])next++
   number=next++
  }
  const section={number,label:field,books:items,stair:!!bays[(number-1)%bays.length][4]}
  sections[number-1]=section
  return section
 }
 for(const [number,{field,books:items}] of reserved){
  groups.get(field).pairs.push(pair(field,items,number))
 }
 for(const field of [...groups.keys()].sort(alphabet.compare)){
  const {automatic,pairs}=groups.get(field)
  automatic.sort(byTitle)
  pairs.sort((a,b)=>a.number-b.number)
  let start=0
  for(const section of pairs){
   const end=start+capacity-section.books.length
   section.books.push(...automatic.slice(start,end))
   section.books.sort(byTitle)
   start=end
  }
  for(;start<automatic.length;start+=capacity)
   pairs.push(pair(field,automatic.slice(start,start+capacity)))
  if(pairs.length>1){
   pairs.sort((a,b)=>a.number-b.number)
   pairs.forEach((section,i)=>section.label+=' · '+(i+1))
  }
 }
 // Keep empty disciplines on the map, including those with only links.
 for(const name of [...names].sort(alphabet.compare)){
  if(name&&name!=='Original collection'&&!groups.has(name))pair(name,[])
 }
 const count=Math.max(1,Math.ceil(sections.length/bays.length))*bays.length
 for(let i=1;i<=count;i++)if(!sections[i-1])pair('Unassigned',[],i)
 return sections
}
