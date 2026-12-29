export const GROUPS=['PRE PRIMARY MORNING STAFF','PRIMARY MORNING STAFF','SECONDARY MORNING STAFF','PRE PRIMARY AFTERNOON STAFF','PRIMARY AFTERNOON STAFF','SECONDARY AFTERNOON STAFF','ADMIN + OFFICE STAFF','Non Teaching Staff'];
const mins=t=>t?+t.slice(0,2)*60 + +t.slice(3,5):0;
export const iso=(y,m,d)=>`${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
export function calculate(month,staff,punches,events,apps,adj,today){
  const [y,m]=month.split('-').map(Number), N=new Date(y,m,0).getDate(), rows=[];
  const open=new Set(Object.values(punches).flatMap(o=>Object.keys(o).filter(k=>o[k].length)));
  for(const s of staff){
    const duties=s.duties||[], p=punches[s.code]||{};
    const first=Math.min(...duties.map(d=>mins(d.in))), last=Math.max(...duties.map(d=>mins(d.out)));
    const relaxed=s.flex||+s.relaxLate||+s.relaxEarly||s.offDays?.length;
    duties.forEach((d,i)=>{
      let abs=0,marks=0,excused=0,unpaid=0,vac=0;
      for(const v of events.filter(e=>e.type==='vacation'&&e.from.startsWith(month))){const last=[...open].filter(k=>iso(y,m,+k)<v.from).sort().pop();
        if(last&&p[last]&&!p[last].length&&!apps.some(a=>a.code===s.code&&a.date===iso(y,m,+last)&&a.decision==='without'))vac+=Math.min(N,v.to.startsWith(month)?+v.to.slice(8):N)-+v.from.slice(8)+1}
      for(let n=1;n<=N;n++){
        const date=iso(y,m,n), day=new Date(y,m-1,n).getDay(), dd=String(n).padStart(2,'0'), hit=p[dd]||[];
        if(s.doj&&date<s.doj){unpaid++;continue}
        if(date>today||!open.has(dd)||!(dd in p))continue;
        const ev=events.filter(e=>date>=e.from&&date<=e.to), hol=ev.find(e=>(e.type==='holiday'||e.type==='vacation')), duty=hol&&(hol.duty||[]).includes(s.code);
                if(s.flex||(hol&&!duty))continue;
        if(!duty&&(day===0||s.offDays?.includes(day)))continue;
        const ok=type=>apps.some(a=>a.code===s.code&&a.date===date&&a.type===type&&a.decision==='without');
        const machine=ev.some(e=>e.type==='machine');
        if(!hit.length){
          if(machine)continue;
          if(ok('Leave'))excused++; else abs++;
          continue;
        }
        const start=mins(day===6?d.sin||d.in:d.in), end=mins(day===6?d.sout||d.out:d.out);
        const single=hit.length<2, isOut=single&&mins(hit[0])>(first+last)/2;
        if(single&&!machine&&!ev.some(e=>e.type==='inonly')&&!ok(isOut?'Late':'Early')&&mins(d.in)===first)marks++;
        if(!isOut&&mins(d.in)===first&&mins(hit[0])>start+(s.grace===''||s.grace==null?5:+s.grace)+(+s.relaxLate||0)&&!ok('Late'))marks++;
        if((!single||isOut)&&mins(d.out)===last&&mins(hit[hit.length-1])<end-(+s.relaxEarly||0)&&!ok('Early'))marks++;
      }
      const due=s.doj?new Date(s.doj+'T00:00'):null; if(due)due.setMonth(due.getMonth()+3);
      const cl=!relaxed&&due&&due<=new Date(y,m-1,1)?1:0, late=Math.floor(marks/3);
      const days=Math.max(0,N+cl-Math.min(cl,excused)-late-abs-unpaid-vac);
      const a=adj[s.code+'_'+i]||{}, eobi=+d.eobi||0;
      rows.push({Code:s.code,Name:s.name,Group:d.group,Basic:+d.salary,'Month days':N,CL:cl,'Late marks':marks,'Late days':late,Absent:abs,'Paid days':days,Arrears:+a.arrears||0,Advance:+a.advance||0,EOBI:eobi,
        Net:Math.round((d.salary/N*days+(+a.arrears||0)-(+a.advance||0)-eobi)*100)/100,key:s.code+'_'+i,'Bank account':s.account||'',cnic:s.cnic||'',title:s.title||'',nonacc:!!s.nonacc||!s.account,desig:d.desig||'',Vacation:vac,nodata:!punches[s.code]});
    });
  }
  return rows.sort((a,b)=>GROUPS.indexOf(a.Group)-GROUPS.indexOf(b.Group)||a.Code-b.Code);
}
