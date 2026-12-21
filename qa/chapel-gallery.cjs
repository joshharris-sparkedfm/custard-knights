// Private review only. Add a row for each independently captured pair of folders.
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'../build/chapel'),out=path.join(root,'../Steam-chapel');
const groups=[
 ['Great Hall','before','routes83',/^(menu|tQuick|tFriends)-/],
 ['Arena','world65','world83',/./],
 ['Front','war65full','war83',/./],
 ['War table','desk65','desk83',/./],
 ['Horde bosses','oven66','kitchen83d',/^boss-/],
 ['Oven Watch','oven75','kitchen83d',/^(build|boss-5|boss-10|boss-15|together|wave|won|joined|door|party)\./],
 ['The last wave','oven75','kitchen83d',/^(won|lost)\./],
 ['Houses','hero65','hero83',/^(hall|quick|company)-/],
 ['Helmet desserts','toppings65','toppings83',/./],
 ['Character motion','action65','strike83',/^(motion|companions|strikes|turn|salutes|gear)\./],
 ['Shield and blade','form65wide','form83wide',/^(bash|heavy|light|stab|honour)\./],
 ['Story fields','journey65','choice83',/^(steve-ride-[012]|bridge-leg-[024678]|biscuit-return-[034]|opening-phase-[012]|puddings-warning|rind-phase-[012]|stirling-phase-0|homecoming-phase-0)\./],
 ['Riders and flock','flock65','flock83',/^(brood|charge)\./],
 ['Battle instructions','ribbon65b','ribbon83',/./],
 ['The parcel','parcel65','parcel83',/^(diversion-|direct-|spoon-(door|parcel|choice)|bridge-vow|tray-choice)/],
 ['House honours','medals70','medals83',/./],
 ['First visit','welcome65','welcome83',/./],
 ['Honours','interval65','interval83',/./],
 ['Custard Cup','cup65','cup83',/^round-/],
 ['Local seats','fitting65','fitting83',/^pair-/],
 ['Fitting room','fitting65','fitting83',/^(horns|collection|cape)-/],
 ['Interiors','rooms65','rooms83',/./],
 ['Duel','crossing65','crossing83',/./],
 ['Theatre','film65','filmControls83',/./],
 ['Pip at the pantry','journey65','banquet83',/^banquet-(grip-[0-2]|defended|phase-[0-3])\./],
 ['Bran and Whisk','journey65','choice83',/^(guard-phase-0|stirling-phase-[12]|puddings-rivals|rind-phase-3|rind-open|rind-divert)\./],
 ['Chapter scenes','book65','book83',/./],
 ['Supper','supper65','supper83',/./],
 ['Bomb fuses','fuses68','fuses83',/./],
 ['Bakehouse','oven67','kitchen83d',/^(wave|build|boss-5|boss-10|boss-15|together)\./],
 ['Wardrobe','hero65','hero83',/^wardrobe/],
 ['Campaign','story65','portraits83',/./],
];
const plates=[];
for(const [name,old,now,pattern] of groups){
 if(!fs.existsSync(path.join(root,old)))continue;
 const list=fs.readdirSync(path.join(root,old)).filter(i=>i.endsWith('.png')&&pattern.test(i)&&fs.existsSync(path.join(root,now,i)));
 list.sort((a,b)=>(a!=='ctf-1280.png')-(b!=='ctf-1280.png')||(!a.includes('1280-720'))-(!b.includes('1280-720'))||a.localeCompare(b));
 if(list.length)plates.push({name,old,now,list});
}
if(plates.length!==groups.length||plates.reduce((n,g)=>n+g.list.length,0)<341)throw Error('Missing Embers comparisons');
const template=fs.readFileSync(path.join(__dirname,'chapel-gallery.html'),'utf8');
fs.mkdirSync(out,{recursive:true});
fs.copyFileSync(path.join(__dirname,'oven-guide.html'),path.join(out,'Oven-Watch.html'));
const armour=['foot','steve','pony'].every(mount=>{
 const dir=path.join(root,mount+'82'),report=path.join(dir,'grid.json');
 if(!fs.existsSync(report))return false;
 const data=JSON.parse(fs.readFileSync(report));
 return data.length===(mount==='foot'?6:12)&&data.every(row=>!row.issues.length&&row.count===688&&fs.existsSync(path.join(dir,row.house+'-'+row.view+'.jpg')));
})&&['ward82','uniform82'].every(d=>fs.existsSync(path.join(root,d,'matrix.json')));
const reel=fs.existsSync(path.join(out,'The-Seventh-Place.mp4'))?'<a href="The-Seventh-Place.mp4">Watch the ending · spoilers</a>':'';
if(armour)fs.copyFileSync(path.join(__dirname,'wardrobe-proof.html'),path.join(out,'Wardrobe.html'));
fs.writeFileSync(path.join(out,'index.html'),template.replace('/*PAIRS*/[]',JSON.stringify(plates)).replace('<!--REEL-->',reel).replace('<!--ARMOUR-->',armour?'<a href="Wardrobe.html">Armourer’s book</a>':''));
console.log(plates.map(p=>p.name+' '+p.list.length).join(', '));
