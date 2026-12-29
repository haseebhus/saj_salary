import {initializeApp} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import {getAuth,signInWithEmailAndPassword,onAuthStateChanged,signOut,setPersistence,browserSessionPersistence,createUserWithEmailAndPassword} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import {getFirestore,collection,doc,getDocs,getDoc,setDoc,deleteDoc} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import {firebaseConfig,ADMIN_EMAIL} from './config.js';
import {GROUPS,calculate,iso} from './payroll.js';
if(!firebaseConfig.apiKey){main.textContent='Add your Firebase config in config.js.';throw 0}
const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app);
const $=s=>document.querySelector(s), esc=v=>String(v??'').replace(/[&<>"]/g,c=>`&#${c.charCodeAt(0)};`);
const all=async c=>(await getDocs(collection(db,c))).docs.map(d=>({id:d.id,...d.data()}));
const one=async(c,id)=>(await getDoc(doc(db,c,id))).data();
let admin=false;
const log=t=>setDoc(doc(db,'logs',String(Date.now())),{t,at:new Date().toLocaleString('en-GB')});
const save=async(c,id,v,merge)=>{await setDoc(doc(db,c,String(id)),v,{merge:!!merge});await log(`Saved ${c} ${id}`)};
const remove=async(c,id)=>{await deleteDoc(doc(db,c,id));await log(`Deleted ${c} ${id}`)};
function excel(rows){const wb=XLSX.utils.book_new(),add=(n,a)=>XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(a),n.slice(0,31)),up=s=>s.toUpperCase();
  for(const g of GROUPS){const list=rows.filter(r=>r.Group===g);if(!list.length)continue;
    add(g,[['S A J ACADEMY'],[`SALARY FOR THE MONTH OF ${month} (${g})`],[],['S.NO','PERS CODE','Name','Designation','CNIC #','Basic Salary','Working Days','Per Day Salary','CL','Late / Early / Punch Not Found','Abs','Total Working Days','Arrears','Advance','EOBI','Net Salary'],
    ...list.map((r,i)=>{const n=i+5;return[i+1,r.Code,up(r.Name),r.desig,r.cnic,r.Basic,r['Month days'],{t:'n',f:`F${n}/G${n}`},r.CL,r['Late marks'],r.Absent+r.Vacation,r['Paid days'],r.Arrears,r.Advance,r.EOBI,{t:'n',v:r.Net,f:`ROUND(H${n}*L${n}+M${n}-N${n}-O${n},2)`}]})])}
  add('ACCOUNT SALARY',[['SNO','pers code','NAME','NIC','Title Of A/C','Account #','Amount'],...rows.filter(r=>!r.nonacc).map((r,i)=>[i+1,r.Code,up(r.Name),r.cnic,r.title,String(r['Bank account']),r.Net])]);
  add('NON ACCOUNT',[['S #','PERS CODE','NAME','CNIC','AMOUNT','SIGNATURE'],...rows.filter(r=>r.nonacc).map((r,i)=>[i+1,r.Code,up(r.Name),r.cnic,r.Net,''])]);
  XLSX.writeFile(wb,`SAJ_SALARY_${month}.xlsx`)}
function slips(rows){$('#slips').innerHTML=rows.map(r=>`<section><img src="logo.jpg" alt=""><h2>SAJ Academy</h2><p>Salary slip, ${month}</p>${table(['Item','Detail'],[['Name',esc(r.Name)],['Code',r.Code],['Designation',esc(r.desig)],['Basic salary',r.Basic],['Paid days',r['Paid days']],['Late marks',r['Late marks']],['Absent',r.Absent+r.Vacation],['Arrears',r.Arrears],['Advance',r.Advance],['EOBI',r.EOBI],['<b>Net salary</b>',`<b>${r.Net.toLocaleString()}</b>`]])}<p>Received by: ______________</p></section>`).join('');print()}
const now=new Date(), today=iso(now.getFullYear(),now.getMonth()+1,now.getDate());
let month=today.slice(0,7), page='Salary';
const field=(l,n,v='',t='text')=>`<label>${l}<input name="${n}" type="${t}" value="${esc(v)}"></label>`;
const pick=(l,n,opts,v)=>`<label>${l}<select name="${n}">${opts.map(o=>{const[k,t]=[].concat(o);return`<option value="${esc(k)}" ${k==v?'selected':''}>${esc(t??k)}</option>`}).join('')}</select></label>`;
const table=(head,rows)=>rows.length?`<div class="wrap"><table><tr>${head.map(h=>`<th>${h}`).join('')}</tr>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}`).join('')}</tr>`).join('')}</table></div>`:'<p>Nothing here yet.</p>';
const data=f=>Object.fromEntries(new FormData(f));
const onSubmit=(id,fn)=>$(id).onsubmit=async e=>{e.preventDefault();try{await fn(data(e.target),e.target)}catch(x){alert(x.message)}};
const click=(sel,fn)=>document.querySelectorAll(sel).forEach(b=>b.onclick=async()=>{try{await fn(b.dataset.id)}catch(x){alert(x.message)}});

const loader='<div class="ldg"><div class="ldr"><img src="logo.jpg" alt=""><i></i><i></i></div><div class="ldt">Please wait...</div><div class="ldb"><b></b></div></div>';
const pages={
async Dashboard(){
  const [staff,m,logs]=await Promise.all([all('staff'),one('months',month),all('logs')]);
  const k=(l,v)=>`<div class="kp">${l}<b>${v}</b></div>`;
  main.innerHTML=`<h2>Dashboard</h2><div class="kps">${k('Staff',staff.length)}${k('Month',month)}${k('Salary status',m?.locked?'Locked':'Open')}${k('Locked total',m?.locked?Math.round(m.rows.reduce((t,r)=>t+r.Net,0)).toLocaleString():'-')}</div><h3>Recent activity</h3>`+table(['When','What'],logs.sort((a,b)=>b.id-a.id).slice(0,10).map(l=>[esc(l.at),esc(l.t)]));
},
async Users(){
  const list=await all('users');
  main.innerHTML=`<h2>View-only users</h2><form id="f" class="grid">${field('Name','name')}${field('Email','email','','email')}${field('Password (10+ characters)','password','','password')}<button class="main">Add user</button></form>`+table(['Name','Email',''],list.map(u=>[esc(u.name),esc(u.email),`<button data-id="${u.id}">Remove access</button>`]));
  onSubmit('#f',async v=>{if(v.password.length<10)throw Error('Use at least 10 characters.');const a2=getAuth(initializeApp(firebaseConfig,'n'+Date.now()));await setPersistence(a2,browserSessionPersistence);const c=await createUserWithEmailAndPassword(a2,v.email,v.password);await save('users',c.user.uid,{name:v.name,email:v.email});await signOut(a2);show()});
  click('[data-id]',async id=>{if(confirm('Remove this user?')){await remove('users',id);show()}});
},
async Salary(){
  const saved=await one('months',month);
  let rows=saved?.rows;
  if(!saved?.locked){
    const [staff,events,apps,pu,adj]=await Promise.all([all('staff'),all('events'),all('apps'),one('punches',month),one('adjust',month)]);
    rows=pu?calculate(month,staff,pu,events,apps,adj||{},today):[];
  }
  main.innerHTML=`<h2>Salary</h2><div class="bar"><input type="month" id="mo" value="${month}"><button id="xl">Download Excel</button><button id="slip">Print salary slips</button><button class="main" id="lock">${saved?.locked?'Unlock month':'Lock month'}</button></div>
  ${rows.length?`<p>Total net salary: <b>${Math.round(rows.reduce((t,r)=>t+r.Net,0)).toLocaleString()}</b></p>`:'<p>Upload this month’s punch record on the Import page.</p>'}`+
  table(['Code','Name','Group','CL','Marks','Absent','Paid days','Net',''],rows.map(r=>[r.Code,esc(r.Name)+(r.nodata?' <mark>no punch data</mark>':''),esc(r.Group),r.CL,r['Late marks'],r.Absent,r['Paid days'],r.Net.toLocaleString(),saved?.locked||!admin?'':`<button data-id="${r.key}">Arrears/Advance</button>`]));
  $('#mo').onchange=e=>{month=e.target.value;show()};
  $('#xl').onclick=()=>excel(rows);$('#slip').onclick=()=>slips(rows);
  $('#lock').onclick=async()=>{if(!rows.length)return;await save('months',month,{locked:!saved?.locked,rows});show()};
  click('[data-id]',async k=>{const arrears=prompt('Arrears amount','0'),advance=prompt('Advance to deduct','0');if(arrears===null||advance===null)return;await save('adjust',month,{[k]:{arrears:+arrears,advance:+advance}},true);show()});
},
async Staff(){
  const list=(await all('staff')).sort((a,b)=>a.code-b.code);
  main.innerHTML=`<h2>Staff</h2><div class="bar"><button class="main" data-id="">Enrol staff</button></div><div id="edit"></div>`+
  table(['Code','Name','Mobile','Groups',''],list.map(s=>[s.code,esc(s.name),esc(s.mobile),esc(s.duties.map(d=>d.group).join(' / ')),`<button data-id="${s.code}">Edit</button>`]));
  click('[data-id]',id=>{
    const s=list.find(x=>String(x.code)===id)||{duties:[]};
    const duty=(i,d={})=>`<fieldset><legend>Duty ${i+1}${i?' (optional second shift or role)':''}</legend>${pick('Group','group'+i,[['','None'],...GROUPS],d.group)}${field('Designation','desig'+i,d.desig)}${field('Basic salary','salary'+i,d.salary,'number')}${field('EOBI','eobi'+i,d.eobi,'number')}${field('In','in'+i,d.in,'time')}${field('Out','out'+i,d.out,'time')}${field('Saturday in','sin'+i,d.sin,'time')}${field('Saturday out','sout'+i,d.sout,'time')}</fieldset>`;
    $('#edit').innerHTML=`<form id="f"><fieldset><legend>Personal</legend>${field('Machine / pers code','code',s.code,'number')}${field('Name','name',s.name)}${field('Father / husband','father',s.father)}${field('Mobile','mobile',s.mobile)}${field('Address','address',s.address)}${field('CNIC','cnic',s.cnic)}${field('Bank account','account',s.account)}${field('Joining date','doj',s.doj,'date')}</fieldset>${duty(0,s.duties[0])}${duty(1,s.duties[1])}
    <fieldset><legend>Relaxation (any of these removes CL)</legend>${field('Late allowed (minutes)','relaxLate',s.relaxLate,'number')}${field('Early leaving (minutes)','relaxEarly',s.relaxEarly,'number')}${field('Weekly off days (1=Mon … 6=Sat, e.g. 1,3)','off',s.offDays?.join(','))}${field('Grace minutes (blank = 5)','grace',s.grace,'number')}${pick('Paid by',
'nonacc',[['','Bank account'],['1','Cheque / cash']],s.nonacc?'1':'')}${pick('Flexible timing','flex',[['','No'],['1','Yes']],s.flex?'1':'')}</fieldset><button class="main">Save staff</button></form>`;
    $('#f [name=code]').readOnly=!!s.code;
    onSubmit('#f',async v=>{
      if(!v.code||!v.name)throw Error('Enter code and name.');
      const duties=[0,1].filter(i=>v['group'+i]).map(i=>Object.fromEntries(['group','desig','salary','eobi','in','out','sin','sout'].map(k=>[k,v[k+i]])));
      const {code,name,father,mobile,address,cnic,account,doj,relaxLate,relaxEarly,grace}=v;
      await save('staff',code,{code:+code,name,father,mobile,address,cnic,account,doj,relaxLate,relaxEarly,grace,nonacc:!!v.nonacc,flex:!!v.flex,offDays:v.off.split(',').map(Number).filter(Boolean),duties});show()});
    scrollTo(0,0);
  });
},
async Events(){
  const [list,staff]=await Promise.all([all('events'),all('staff')]);
  main.innerHTML=`<h2>Events</h2><form id="f" class="grid">${field('Name','name')}${pick('Type','type',[['holiday','Holiday / sudden off'],['machine','Machine fault'],['inonly','Only In punch day'],['vacation','Vacation']])}${field('From','from',today,'date')}${field('To','to',today,'date')}
  <label>Called on duty (hold Ctrl for several)<select name="duty" multiple size="6">${staff.map(s=>`<option value="${s.code}">${esc(s.name)}</option>`).join('')}</select></label><button class="main">Add event</button></form>`+
  table(['Name','Type','From','To','On duty',''],list.map(e=>[esc(e.name),e.type,e.from,e.to,(e.duty||[]).length,`<button data-id="${e.id}">Delete</button>`]));
  onSubmit('#f',async(v,f)=>{if(!v.name||v.to<v.from)throw Error('Enter a name and a valid date range.');await save('events',Date.now(),{name:v.name,type:v.type,from:v.from,to:v.to,duty:[...f.duty.selectedOptions].map(o=>+o.value)});show()});
  click('[data-id]',async id=>{if(confirm('Delete this event?')){await remove('events',id);show()}});
},
async Applications(){
  const [list,staff]=await Promise.all([all('apps'),all('staff')]);
  const name=c=>esc(staff.find(s=>s.code===c)?.name||c);
  const opts=[['without','Approve without deduction'],['with','Approve with deduction'],['rejected','Reject']];
  main.innerHTML=`<h2>Applications</h2><form id="f" class="grid">${pick('Staff','code',staff.map(s=>[s.code,s.name]))}${field('Date','date',today,'date')}${pick('Type','type',[['Leave'],['Late'],['Early','Early going']])}${pick('Decision','decision',opts)}${field('Note','note')}<button class="main">Save decision</button></form>`+
  table(['Date','Staff','Type','Decision','Note',''],list.sort((a,b)=>b.date.localeCompare(a.date)).map(a=>[a.date,name(a.code),a.type,opts.find(o=>o[0]===a.decision)[1],esc(a.note),`<button data-id="${a.id}">Delete</button>`]));
  onSubmit('#f',async v=>{await save('apps',`${v.code}_${v.date}_${v.type}`,{...v,code:+v.code});show()});
  click('[data-id]',async id=>{if(confirm('Delete this application?')){await remove('apps',id);show()}});
},
async Import(){
  main.innerHTML=`<h2>Import</h2><p><label>Salary workbook (first time)<input type="file" id="sal" accept=".xlsx"></label></p><p>Punch month <input type="month" id="mo" value="${month}"></p><p><label>Punch record (workbook with Person Code and date columns)<input type="file" id="pun" accept=".xlsx,.xls"></label></p><p id="msg"></p>`;
  $('#mo').onchange=e=>month=e.target.value;
  const read=async f=>XLSX.read(await f.arrayBuffer());
  const rowsOf=ws=>XLSX.utils.sheet_to_json(ws,{header:1,defval:''});
  const time=v=>typeof v==='number'?new Date(Math.round(v*1440)*6e4).toISOString().slice(11,16):'';
  const date=v=>{if(typeof v==='number')return new Date(Math.round((v-25569)*864e5)).toISOString().slice(0,10);const x=String(v).match(/^(\d\d)-(\d\d)-(\d{4})$/);return x?`${x[3]}-${x[2]}-${x[1]}`:''};
  const run=(id,fn)=>$(id).onchange=async e=>{try{$('#msg').innerHTML=loader;$('#msg').textContent=await fn(await read(e.target.files[0]))}catch(x){$('#msg').textContent='Import failed: '+x.message}};
  run('#sal',async wb=>{
    const out={},noDate=[];
    wb.SheetNames.forEach(sn=>{const group=GROUPS.find(g=>sn.replace(/[\s-]+$/,'')===g);if(!group)return;
      for(const r of rowsOf(wb.Sheets[sn]).slice(5)){if(typeof r[1]!=='number'||!r[2])continue;
        const s=out[r[1]]||={code:r[1],name:String(r[2]).replace(/\s*\(\d\w+ Shift\)/i,''),duties:[]};
        if(date(r[3]))s.doj=date(r[3]);if(r[5])s.cnic=String(r[5]);if(r[6])s.title=String(r[6]);if(r[7])s.account=String(r[7]);if(r[19]==='Depends')s.flex=true;
        s.duties.push({group,desig:r[4],salary:r[8],eobi:r[17]||0,in:time(r[19]),out:time(r[20]),sin:time(r[21]),sout:time(r[22])});}});
    const na=wb.Sheets['NON ACCOUNT'];if(na)for(const r of rowsOf(na))if(out[r[2]])out[r[2]].nonacc=true;
    for(const s of Object.values(out)){await save('staff',s.code,s,true);if(!s.doj)noDate.push(s.code)}
    return `${Object.keys(out).length} staff imported. Set relaxations on the Staff page.${noDate.length?' Add joining dates for: '+noDate.join(', '):''}`;
  });
  run('#pun',async wb=>{
    const rows=rowsOf(wb.Sheets['PUNCH RECORD']||wb.Sheets[wb.SheetNames[0]]), h=rows[0], c=h.indexOf('Person Code');
    const cols=h.map((v,i)=>[String(v).match(/^(\d\d)-(\d\d)$/),i]).filter(([x])=>x&&x[1]===month.slice(5));
    if(c<0||!cols.length)throw Error('No Person Code or date columns for '+month);
    const out={};
    for(const r of rows.slice(1)){if(!r[c])continue;out[+r[c]]=Object.fromEntries(cols.filter(([x,i])=>!/OFF/i.test(r[i])).map(([x,i])=>[x[2],String(r[i]).match(/\d\d:\d\d/g)||[]]))}
    await save('punches',month,out);return `Punches saved for ${Object.keys(out).length} staff.`;
  });
}};
function show(){
  const names=admin?['Dashboard','Salary','Staff','Events','Applications','Import','Users']:['Dashboard','Salary','Staff'];
  nav.innerHTML='<div class="brand"><img src="logo.jpg" alt=""><b>SAJ Salary</b></div>'+names.map(p=>`<button class="${p===page?'on':''}" data-p="${p}">${p}</button>`).join('')+'<button id="out">Sign out</button>';
  nav.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{page=b.dataset.p;show()});
  $('#out').onclick=()=>signOut(auth);
  main.innerHTML=loader;
  pages[page]().catch(e=>main.textContent='Could not load: '+e.message);
}
let idle;const arm=()=>{clearTimeout(idle);idle=setTimeout(()=>auth.currentUser&&signOut(auth),6e5)};['click','keydown','touchstart'].forEach(e=>addEventListener(e,arm));
onAuthStateChanged(auth,u=>{
  nav.hidden=!u;admin=u?.email===ADMIN_EMAIL;document.body.className=u?(admin?'':'viewer'):'login';page='Dashboard';$('#slips').innerHTML='';
  if(u){arm();return show()}
  main.innerHTML=`<form id="f" class="card"><img src="logo.jpg" alt="SAJ Academy logo"><h1>SAJ Academy</h1><p>Salary portal</p>${field('Email','email','','email')}${field('Password','password','','password')}<button class="main">Sign in</button></form>`;
  onSubmit('#f',async v=>{await setPersistence(auth,browserSessionPersistence);await signInWithEmailAndPassword(auth,v.email,v.password)});
});
