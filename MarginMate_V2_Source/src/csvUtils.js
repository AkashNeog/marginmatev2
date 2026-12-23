// Small RFC-4180-style CSV reader (supports quoted commas, escaped quotes and newlines).
export function parseCSV(text) {
  const rows=[]; let row=[], cell='', quoted=false;
  for(let i=0;i<text.length;i++){
    const ch=text[i], next=text[i+1];
    if(quoted){
      if(ch==='"' && next==='"'){cell+='"';i++}
      else if(ch==='"') quoted=false;
      else cell+=ch;
    } else if(ch==='"' && cell===''){quoted=true}
    else if(ch===','){row.push(cell.trim());cell=''}
    else if(ch==='\n'){row.push(cell.trim());if(row.some(v=>v!==''))rows.push(row);row=[];cell=''}
    else if(ch==='\r'){}
    else cell+=ch;
  }
  row.push(cell.trim()); if(row.some(v=>v!==''))rows.push(row);
  if(!rows.length)return {headers:[],records:[]};
  const headers=rows[0].map((h,i)=>(h||`Column ${i+1}`).replace(/^\uFEFF/,''));
  const records=rows.slice(1).map(values=>Object.fromEntries(headers.map((h,i)=>[h,values[i]??''])));
  return {headers,records};
}
export function normaliseDate(value){
  if(!value)return '';
  const s=String(value).trim();
  if(/^\d{4}-\d{2}-\d{2}$/.test(s))return s;
  const d=new Date(s); if(!Number.isNaN(d.getTime()))return d.toISOString().slice(0,10);
  const m=s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/);
  if(m){const year=m[3].length===2?`20${m[3]}`:m[3];return `${year}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`}
  return '';
}
export function toNumber(value){
  if(value===null||value===undefined||String(value).trim()==='')return null;
  const n=Number(String(value).replace(/[₹,\s]/g,'').replace(/%$/,''));
  return Number.isFinite(n)?n:null;
}
