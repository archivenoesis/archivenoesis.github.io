// Each row starts with the artwork filename, followed by searchable phrases and prefixes.
const groups = {
'Mathematics':[
'abacus arithmetic math maths mathematics numeracy mth mat mmat',
'algebra polynomials algebraic',
'geometry geometric euclidean',
'calculus calc derivatives integrals differentiation analysis differential-equations',
'matrix matrices linear-algebra',
'probability probabilistic stochastic',
'statistics stat stats biostatistics statistical',
'graphs graph-theory networks-theory discrete-mathematics discrete-math combinatorics',
'trigonometry trigonometric trig sinusoidal',
'topology manifolds',
'fractals chaos chaos-theory',
'measurement numerical-methods numerical-analysis',
'data-analysis analytics quantitative-methods',
'infinity limits logic set-theory',
'polyhedron solid-geometry solids',
'trees decision-trees algorithms data-structures dsa'],
'Physical Sciences':[
'atom physics phy phys quantum nuclear atomic mechanics thermodynamics dynamics relativity',
'chemistry chem chm organic-chemistry inorganic analytical-chemistry',
'magnet magnetism electricity electromagnetism electromagnetic',
'astronomy astro astrophysics cosmology',
'planet planets planetary solar-system space',
'minerals mineralogy rocks crystallography',
'geology earth-science geol volcanology earthquakes',
'ocean oceanography marine-science oceans hydrology',
'weather meteorology climate climatology atmospheric',
'geography geog geo gis cartography geoscience',
'satellite remote-sensing aerospace-science',
'acoustics sound vibration',
'pendulum oscillations kinematics',
'energy electronics electric circuits',
'molecule molecular-chemistry biochemistry biochem organic',
'balance mass equilibrium'],
'Life & Health':[
'dna genetics genomics biotechnology biotech molecular-biology bioinformatics',
'heart cardiology physiology medicine medical med health healthcare',
'brain neuroscience psychology psych psy mental-health behavioral-science cognitive',
'anatomy skeletal kinesiology orthopedics',
'dentistry dental dent',
'clinical diagnostics public-health epidemiology medtech medical-technology',
'pharmacy pharmacology pharmaceutical drugs pharm',
'nursing nurs midwifery ncm first-aid',
'cell biology bio biol cytology cell-biology cellular',
'microbiology bacteria virology immunology pathology parasitology',
'botany plant plants forestry horticulture',
'zoology entomology insects animals evolution',
'fisheries marine-biology aquaculture',
'agriculture agri agronomy farming crop-science',
'veterinary vet animal-science',
'nutrition dietetics food-science'],
'Computer Science':[
'computer cs csc comp computing computers computer-science it ict information-technology informatics software',
'processor hardware microprocessor assembly computer-architecture embedded-systems',
'database databases sql dbms data-management',
'networking networks network telecommunications wireless',
'security cybersecurity cryptography infosec cyber network-security',
'ai artificial-intelligence robotics intelligent-systems',
'cloud servers distributed-systems devops cloud-computing',
'mobile android ios mobile-development apps',
'web html css javascript web-development frontend backend',
'games gaming game-dev game-development',
'programming code coding python java cpp csharp rust oop compiler compilers',
'flowchart software-engineering systems-analysis uml',
'neural machine-learning ml deep-learning data-science neural-networks',
'graphics computer-graphics rendering 3d modelling modeling',
'interface ui ux hci interaction usability',
'storage files operating-systems os linux'],
'Engineering':[
'gears engineering engr engg mechanical me machines machine-design',
'bridge civil ce civil-engineering structural structures statics',
'circuit ece computer-engineering cpe electronics-engineering digital-logic',
'architecture arch architectural',
'construction safety occupational-health industrial-engineering ie',
'turbine fluid-mechanics fluids power-plants',
'aviation aeronautics aerospace aerodynamics flight',
'maritime navigation marine-engineering naval',
'automotive automobiles transport transportation',
'automation mechatronics control-systems instrumentation',
'solar renewable-energy renewables',
'electrical ee electrical-engineering power-systems',
'hydraulics water water-resources',
'planning urban-planning surveying',
'drafting cad technical-drawing design-engineering',
'crane materials materials-science manufacturing'],
'Humanities & Society':[
'writing english eng grammar composition poetry creative-writing',
'languages language linguistics spanish french japanese korean mandarin chinese translation filipino fil tagalog panitikan wika',
'philosophy philo phil ethics metaphysics epistemology humanities hum',
'history hist historical world-history medieval kasaysayan',
'law legal justice jurisprudence criminology crim constitution',
'archives philippine-history rizal readings-in-philippine-history rph buhay',
'government political-science politics polsci public-administration civics governance',
'archaeology anthropology anthro civilization ancient',
'exploration world contemporary-world globalization international-relations',
'diplomacy international-studies negotiation peace peace-education',
'pen research thesis capstone methods methodology academic-writing',
'literature lit reading literary novels',
'religion theology religious-studies christianity',
'culture asian-studies islam islamic-studies cultural-studies',
'typewriter journalism technical-writing',
'society sociology soc social-science social-sciences social-work community gender nstp cwts ge general-education'],
'Arts & Media':[
'painting art arts fine-arts art-appreciation visual-arts',
'music mus music-theory mapeh',
'theater theatre acting drama performance',
'dance ballet dancing',
'film cinema movies video animation multimedia',
'photography photo photographic',
'guitar strings',
'drawing illustration sketching',
'violin orchestra classical-music',
'fashion textiles sewing tailoring',
'sculpture art-history',
'design graphic-design typography digital-art',
'news media media-literacy press',
'speech communication comm communications speaking purpcom purposive-communication',
'radio broadcasting audio',
'books education educ library-science reading-comprehension'],
'Business & Professional Studies':[
'accounting accountancy acct acc auditing bookkeeping taxation',
'finance banking money investments financial-management',
'economics econ econometrics macroeconomics microeconomics',
'business management bus mba human-resources hr leadership organization project-management',
'marketing advertising branding sales',
'bank commerce trade',
'logistics supply-chain operations-management',
'entrepreneurship entrepreneur startups retail',
'culinary cooking cookery baking',
'tourism travel',
'hospitality hotel restaurant-management',
'teaching pedagogy teacher curriculum assessment learning professional-education',
'sports basketball athletics',
'fitness physical-education pe pathfit exercise wellness',
'strategy chess critical-thinking',
'environment environmental-science environmental ecology sustainability conservation biodiversity'],
'Original collection':['macintosh operating-system','microscope lab laboratory experimental-physics','prism optics light refraction','dice chance','self understanding-the-self uts self-development','library reviewer']
}
const assets=Object.entries(groups).flatMap(([field,entries])=>entries.map(entry=>{
 const [id,...words]=entry.split(' ')
 return {field,id,words:[id,...words]}
}))
const fields={atom:'Physics',magnet:'Physics',pendulum:'Physics',acoustics:'Physics',energy:'Physics',prism:'Physics',self:'General Education',microscope:'Laboratory Sciences',macintosh:'Computer Science',library:'General Education',dice:'Mathematics',molecule:'Chemistry'}
// Original engravings already include their own compass lines and stars.
const plainCovers=new Set(assets.filter(a=>a.field!=='Original collection').map(a=>a.id))
function frameCover(image,key){
 if(!plainCovers.has(key))return image
 const frame=document.createElement('span')
 frame.className='celestial'
 frame.append(image)
 return frame
}
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
function classify(r){
 const topics=r.topics||[],prefix=slug(r.name).replace(/([a-z])([0-9])/g,'$1-$2')
 const explicit=assets.find(a=>topics.includes('cover-'+a.id))
 let best=0,chosen=assets.find(a=>a.id==='library')
 for(const [source,weight] of [[topics.filter(t=>!/^(cover|field)-/.test(t)).join(' '),120],[prefix,80],[r.description||'',45]]){
  const line='-'+slug(source)+'-'
  for(const a of assets)for(const w of a.words){
   if(w==='reviewer'||!line.includes('-'+w+'-')||(weight===45&&w.length<=2))continue
   const score=(weight===80&&prefix.match(/^[a-z]+-[0-9]/ )&&prefix.startsWith(w+'-')?33:weight)+Math.min(w.length,24)+(w.includes('-')?8:0)
   if(score>best){best=score;chosen=a}
  }
 }
 const art=explicit||chosen
 const custom=topics.find(t=>t.startsWith('field-')&&t.length>6)
 const title=s=>s.replace(/[-_]+/g,' ').replace(/\b[a-z]/g,c=>c.toUpperCase())
 const field=custom?title(custom.slice(6)):fields[(best?chosen:art).id]||(best?chosen:art).field
 const code=r.name.match(/^([a-z]+)[-_ ]?(\d+(?:\.\d+)?[a-z]?)(?:$|[-_])/i)
 const label=code?code[1].toUpperCase()+' '+code[2].toUpperCase():art.id==='library'?'STUDY':art.id.toUpperCase().replace(/-/g,' ')
 const name=title(code?r.name.slice(code[0].length):r.name).trim()||label
 const palette=['e9efff cddcff 2548a8','e0f3ef bfe6df 046559','f0ebfc ded1fa 6238a6','fbefe2 f6d9bf 934414','fae8ee f5cfdc 972951','e6f1f8 cce2ef 155070','ebf2de d8e7bf 425e1a']
 const hash=[...r.name].reduce((n,c)=>(31*n+c.charCodeAt())>>>0,0)
 return [r.name,label,name,field,r.description||field+' study materials',palette[hash%palette.length],!!r.has_pages,art.id,topics.join(' ')]
}
