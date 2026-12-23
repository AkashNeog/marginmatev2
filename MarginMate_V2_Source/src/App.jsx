import { useEffect, useMemo, useState, useId } from 'react'
import {
  Activity, ArrowDownRight, ArrowUpRight, Calculator, ChevronDown, CircleHelp,
  LayoutDashboard, Menu, ReceiptText, Settings2, Sparkles, TrendingUp, Wallet,
  X, LogOut, Plus, Search, Trash2, Save, Store, LockKeyhole, Mail, UserRound,
  Utensils, RefreshCw, FileUp, ShieldCheck
} from 'lucide-react'
import DashboardV2 from './DashboardV2'
import ImportOrders from './ImportOrders'
import ProfitGuard from './ProfitGuard'
import {
  createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut,
  onAuthStateChanged, sendPasswordResetEmail, updateProfile
} from 'firebase/auth'
import {
  addDoc, collection, doc, getDoc, getDocs, onSnapshot, orderBy, query,
  serverTimestamp, setDoc, deleteDoc
} from 'firebase/firestore'
import { auth, db, firebaseConfigured } from './firebase'

const money = n => new Intl.NumberFormat('en-IN', { style:'currency', currency:'INR', maximumFractionDigits:2 }).format(Number.isFinite(Number(n)) ? Number(n) : 0)
const emptyForm = { platform:'Swiggy', orderId:'', orderDate:new Date().toISOString().slice(0,10), orderValue:500, restaurantDiscount:30, commissionRate:20, gstRate:18, paymentFee:10, adCost:8, packaging:20, ingredients:145, otherCosts:5 }
const roundMoney = n => Math.round((Number(n) + Number.EPSILON) * 100) / 100
const calc = f => {
  const orderValue = Number(f.orderValue||0)
  const commission = roundMoney(orderValue * Number(f.commissionRate||0) / 100)
  const gst = roundMoney(commission * Number(f.gstRate||0) / 100)
  const deductions = [
    ['Platform commission', commission], ['GST on commission', gst],
    ['Payment gateway fee', Number(f.paymentFee||0)], ['Restaurant-funded discount', Number(f.restaurantDiscount||0)],
    ['Advertising cost', Number(f.adCost||0)], ['Packaging cost', Number(f.packaging||0)],
  ]
  const platformDeductions = roundMoney(deductions.reduce((sum, item) => sum + item[1], 0))
  const totalCosts = roundMoney(platformDeductions + Number(f.ingredients||0) + Number(f.otherCosts||0))
  const profit = roundMoney(orderValue - totalCosts)
  return { commission, gst, deductions, platformDeductions, profit, margin: orderValue>0 ? profit/orderValue*100 : 0 }
}
const profitStatus = value => { const p=roundMoney(value); return p>0?'Profit':p<0?'Loss':'Break-even' }
const dateLabel = d => d ? new Date(d + 'T00:00:00').toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'}) : '—'

function Field({ label, value, onChange, suffix = '₹', type = 'number' }) {
  const inputId = useId()

  return (
    <div className="field">
      <div className="field-label-row">
        <label htmlFor={inputId}>{label}</label>
      </div>
      <div className="input-wrap">
        {suffix === '₹' && <b>₹</b>}
        <input
          id={inputId}
          type={type === 'number' ? 'text' : type}
          inputMode={type === 'number' ? 'decimal' : undefined}
          value={value ?? ''}
          onChange={e => onChange(e.target.value)}
        />
        {suffix !== '₹' && <b className="suffix">{suffix}</b>}
      </div>
    </div>
  )
}

function PlatformField({ value, onChange }) {
  const inputId = useId()

  return (
    <div className="field">
      <div className="field-label-row">
        <label htmlFor={inputId}>Delivery platform</label>
      </div>
      <div className="select-wrap">
        <select id={inputId} value={value} onChange={e => onChange(e.target.value)}>
          <option>Swiggy</option>
          <option>Zomato</option>
        </select>
        <ChevronDown size={16} />
      </div>
    </div>
  )
}
function Stat({title,value,icon:Icon,note}) { return <div className="stat-card"><div className="stat-top"><span>{title}</span><div className="stat-icon"><Icon size={18}/></div></div><strong className="stat-value">{value}</strong><div className="stat-change"><span>{note}</span></div></div> }
function Platform({name}) { return <span className="platform-name"><i className={name==='Swiggy'?'swiggy-dot':'zomato-dot'}/>{name}</span> }

function SetupScreen() {
  return <div className="auth-shell"><div className="auth-card setup-card"><div className="brand auth-brand"><div className="brand-mark"><Activity size={21}/></div><div><strong>MarginMate</strong></div></div><div className="auth-icon"><Settings2/></div><h1>Connect your Firebase project</h1><p>MarginMate is ready, but it needs your Firebase web-app configuration before accounts and cloud data can work.</p><ol className="setup-steps"><li>Create a project in Firebase Console.</li><li>Enable Authentication → Email/Password.</li><li>Create a Firestore Database.</li><li>Copy the Firebase web app configuration into your <code>.env</code> file.</li><li>Publish the included Firestore security rules.</li></ol><p className="subheading">See <strong>FIREBASE_SETUP.md</strong> in the project folder for the exact steps.</p></div></div>
}

function AuthScreen() {
  const [mode,setMode]=useState('login'), [name,setName]=useState(''), [email,setEmail]=useState(''), [password,setPassword]=useState(''), [error,setError]=useState(''), [busy,setBusy]=useState(false), [message,setMessage]=useState('')
  const submit=async e=>{e.preventDefault();setError('');setMessage('');setBusy(true);try{
    if(mode==='signup'){
      if(password.length<8) throw new Error('Use a password with at least 8 characters.')
      const cred=await createUserWithEmailAndPassword(auth,email.trim(),password)
      if(name.trim()) await updateProfile(cred.user,{displayName:name.trim()})
      await setDoc(doc(db,'users',cred.user.uid),{name:name.trim(),email:email.trim().toLowerCase(),createdAt:serverTimestamp()})
    } else if(mode==='reset') { await sendPasswordResetEmail(auth,email.trim());setMessage('Password reset email sent. Check your inbox.');setMode('login') }
    else await signInWithEmailAndPassword(auth,email.trim(),password)
  }catch(err){setError(friendlyError(err))}finally{setBusy(false)}}
  return <div className="auth-shell"><form className="auth-card" onSubmit={submit}><div className="brand auth-brand"><div className="brand-mark"><Activity size={21}/></div><div><strong>MarginMate</strong></div></div><p className="eyebrow">RESTAURANT WORKSPACE</p><h1>{mode==='signup'?'Create your account':mode==='reset'?'Reset your password':'Know what every order actually earns.'}</h1><p className="subheading">{mode==='signup'?'Start understanding what every order actually earns.':'Estimate your Swiggy and Zomato order profit after commissions, GST, discounts, ads, ingredients and other costs.'}</p>
    {mode==='signup'&&<label className="auth-field"><span>Your name</span><div><UserRound size={17}/><input value={name} onChange={e=>setName(e.target.value)} placeholder="Full name" required/></div></label>}
    <label className="auth-field"><span>Email address</span><div><Mail size={17}/><input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" required/></div></label>
    {mode!=='reset'&&<label className="auth-field"><span>Password</span><div><LockKeyhole size={17}/><input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 8 characters" required minLength={8}/></div></label>}
    {error&&<div className="auth-error">{error}</div>}{message&&<div className="auth-success">{message}</div>}
    <button className="primary-button auth-submit" disabled={busy}>{busy?'Please wait…':mode==='signup'?'Create account':mode==='reset'?'Send reset link':'Sign in'}</button>
    {mode==='login'&&<a className="demo-button" href="https://restaurant-margin-analyser.vercel.app/" target="_blank" rel="noopener noreferrer">Try Demo</a>}
    <div className="auth-links">{mode==='login'?<><button type="button" onClick={()=>setMode('reset')}>Forgot password?</button><span>New to MarginMate? <button type="button" onClick={()=>setMode('signup')}>Create account</button></span></>:<span>Already have an account? <button type="button" onClick={()=>setMode('login')}>Sign in</button></span>}</div>
  </form></div>
}

function Onboarding({user,onComplete}) {
  const [form,setForm]=useState({restaurantName:'',ownerName:user.displayName||'',restaurantType:'Restaurant',outlets:'1',city:'',state:'',platform:'Both'})
  const [busy,setBusy]=useState(false),[error,setError]=useState('')
  const update=(k,v)=>setForm(p=>({...p,[k]:v}))
  const submit=async e=>{e.preventDefault();setBusy(true);setError('');try{
    const restaurantRef=doc(collection(db,'restaurants'))
    await setDoc(restaurantRef,{name:form.restaurantName.trim(),ownerUid:user.uid,ownerName:form.ownerName.trim(),restaurantType:form.restaurantType,outletCount:Number(form.outlets),city:form.city.trim(),state:form.state.trim(),primaryPlatform:form.platform,createdAt:serverTimestamp(),updatedAt:serverTimestamp()})
    await setDoc(doc(db,'restaurants',restaurantRef.id,'members',user.uid),{uid:user.uid,role:'owner',email:user.email,joinedAt:serverTimestamp()})
    await setDoc(doc(db,'users',user.uid),{name:form.ownerName.trim(),email:user.email,activeRestaurantId:restaurantRef.id},{merge:true})
    onComplete({id:restaurantRef.id,...form})
  }catch(err){setError(friendlyError(err))}finally{setBusy(false)}}
  return <div className="auth-shell"><form className="auth-card onboarding-card" onSubmit={submit}><div className="auth-icon"><Store/></div><p className="eyebrow">LET'S SET UP YOUR WORKSPACE</p><h1>Tell us about your restaurant</h1><p className="subheading">This creates a private workspace for your restaurant's orders and financial data.</p>
    <label className="auth-field"><span>Restaurant / cloud kitchen name</span><div><Store size={17}/><input value={form.restaurantName} onChange={e=>update('restaurantName',e.target.value)} required placeholder="e.g. River Kitchen"/></div></label>
    <label className="auth-field"><span>Owner's name</span><div><UserRound size={17}/><input value={form.ownerName} onChange={e=>update('ownerName',e.target.value)} required placeholder="Your name"/></div></label>
    <div className="form-grid"><label className="auth-field"><span>Business type</span><select value={form.restaurantType} onChange={e=>update('restaurantType',e.target.value)}><option>Restaurant</option><option>Cloud kitchen</option><option>Cafe</option><option>Other</option></select></label><label className="auth-field"><span>Number of outlets</span><input type="number" min="1" max="100" value={form.outlets} onChange={e=>update('outlets',e.target.value)} required/></label></div>
    <div className="form-grid"><label className="auth-field"><span>City</span><input value={form.city} onChange={e=>update('city',e.target.value)} placeholder="City"/></label><label className="auth-field"><span>State</span><input value={form.state} onChange={e=>update('state',e.target.value)} placeholder="State"/></label></div>
    <label className="auth-field"><span>Delivery platforms</span><select value={form.platform} onChange={e=>update('platform',e.target.value)}><option>Both</option><option>Swiggy</option><option>Zomato</option><option>Other</option></select></label>
    {error&&<div className="auth-error">{error}</div>}<button className="primary-button auth-submit" disabled={busy}>{busy?'Creating workspace…':'Create restaurant workspace'}</button>
  </form></div>
}

function App() {
  const [user,setUser]=useState(undefined),[restaurant,setRestaurant]=useState(null),[orders,setOrders]=useState([]),[page,setPage]=useState('Dashboard'),[form,setForm]=useState(emptyForm),[mobileMenu,setMobileMenu]=useState(false),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[error,setError]=useState(''),[search,setSearch]=useState(''),[period,setPeriod]=useState('30'),[editingId,setEditingId]=useState(null)
  useEffect(()=>{if(!firebaseConfigured)return;return onAuthStateChanged(auth,u=>setUser(u))},[])
  useEffect(()=>{if(!user||!db)return;let cancelled=false;(async()=>{try{const u=await getDoc(doc(db,'users',user.uid));if(cancelled)return;const rid=u.exists()?u.data().activeRestaurantId:null;if(!rid){setRestaurant(null);return}const r=await getDoc(doc(db,'restaurants',rid));if(!cancelled)setRestaurant(r.exists()?{id:r.id,...r.data()}:null)}catch(e){setError(friendlyError(e))}})();return()=>{cancelled=true}},[user])
  useEffect(()=>{if(!user||!restaurant?.id)return;const q=query(collection(db,'restaurants',restaurant.id,'orders'),orderBy('orderDate','desc'));return onSnapshot(q,s=>setOrders(s.docs.map(d=>({id:d.id,...d.data()}))),e=>setError(friendlyError(e)))},[user,restaurant?.id])
  const update=(k,v)=>setForm(p=>({...p,[k]:v}))
  const result=useMemo(()=>calc(form),[form])
  const filteredOrders=useMemo(()=>{const cutoff=new Date();cutoff.setDate(cutoff.getDate()-Number(period));return orders.filter(o=>!o.orderDate||new Date(o.orderDate+'T23:59:59')>=cutoff)},[orders,period])
  const stats=useMemo(()=>{const revenue=filteredOrders.reduce((s,o)=>s+Number(o.orderValue||0),0),profit=filteredOrders.reduce((s,o)=>s+Number(o.profit||0),0);return {revenue,profit,count:filteredOrders.length,margin:revenue?profit/revenue*100:0}},[filteredOrders])
  const platformCounts=useMemo(()=>({Swiggy:filteredOrders.filter(o=>o.platform==='Swiggy').length,Zomato:filteredOrders.filter(o=>o.platform==='Zomato').length}),[filteredOrders])
  const navItems=[{name:'Dashboard',icon:LayoutDashboard},{name:'Import orders',icon:FileUp},{name:'Profit calculator',icon:Calculator},{name:'Profit Guard',icon:ShieldCheck},{name:'Order history',icon:ReceiptText}]
  const saveOrder=async()=>{if(!restaurant?.id)return;if(!(Number(form.orderValue)>0)){setError('Order value must be greater than zero.');return}setBusy(true);setError('');setNotice('');try{
    const payload={orderId:form.orderId.trim()||`ORD-${Date.now().toString().slice(-7)}`,platform:form.platform,orderDate:form.orderDate,orderValue:Number(form.orderValue),restaurantDiscount:Number(form.restaurantDiscount),commissionRate:Number(form.commissionRate),gstRate:Number(form.gstRate),paymentFee:Number(form.paymentFee),adCost:Number(form.adCost),packaging:Number(form.packaging),ingredients:Number(form.ingredients),otherCosts:Number(form.otherCosts),commission:result.commission,gst:result.gst,profit:result.profit,margin:result.margin,createdBy:user.uid,updatedAt:serverTimestamp()}
    if(editingId) await setDoc(doc(db,'restaurants',restaurant.id,'orders',editingId),payload,{merge:true});else await addDoc(collection(db,'restaurants',restaurant.id,'orders'),{...payload,createdAt:serverTimestamp()})
    setNotice(editingId?'Order updated successfully.':'Order saved successfully.');setEditingId(null);setPage('Order history');setForm(emptyForm)
  }catch(e){setError(friendlyError(e))}finally{setBusy(false)}}
  const editOrder=o=>{setForm({platform:o.platform||'Swiggy',orderId:o.orderId||'',orderDate:o.orderDate||new Date().toISOString().slice(0,10),orderValue:o.orderValue||0,restaurantDiscount:o.restaurantDiscount||0,commissionRate:o.commissionRate||0,gstRate:o.gstRate||18,paymentFee:o.paymentFee||0,adCost:o.adCost||0,packaging:o.packaging||0,ingredients:o.ingredients||0,otherCosts:o.otherCosts||0});setEditingId(o.id);setPage('Profit calculator')}
  const removeOrder=async id=>{if(!confirm('Delete this order permanently?'))return;try{await deleteDoc(doc(db,'restaurants',restaurant.id,'orders',id));setNotice('Order deleted.')}catch(e){setError(friendlyError(e))}}
  const logout=async()=>{await signOut(auth);setRestaurant(null);setOrders([])}
  if(!firebaseConfigured)return <SetupScreen/>
  if(user===undefined)return <div className="loading-screen"><div className="brand-mark"><Activity/></div><p>Loading MarginMate…</p></div>
  if(!user)return <AuthScreen/>
  if(restaurant===null)return <Onboarding user={user} onComplete={setRestaurant}/>
  const pageTitle=page==='Profit calculator'?'Profit calculator':page
  const filteredHistory=orders.filter(o=>`${o.orderId} ${o.platform}`.toLowerCase().includes(search.toLowerCase()))
  const swiggyPct=stats.count?platformCounts.Swiggy/stats.count*100:0
  const maxVal=Math.max(1,...filteredOrders.slice(0,14).map(o=>Number(o.orderValue||0)))
  return <div className="app-shell">
    <aside className={`sidebar ${mobileMenu?'open':''}`}><div className="brand"><div className="brand-mark"><Activity size={21}/></div><div><strong>MarginMate</strong></div><button className="close-menu" onClick={()=>setMobileMenu(false)} aria-label="Close menu"><X size={19}/></button></div><div className="workspace-label">WORKSPACE</div><nav>{navItems.map(({name,icon:Icon})=><button key={name} className={`nav-item ${page===name?'active':''}`} onClick={()=>{setPage(name);setMobileMenu(false);setError('');setNotice('')}}><Icon size={18}/><span>{name}</span></button>)}</nav><div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><CircleHelp size={17}/></div><strong>{restaurant.name}</strong><p>{restaurant.city||'Restaurant workspace'} · {restaurant.restaurantType}</p><button onClick={()=>setPage('Settings')}>Workspace settings ↗</button></div><div className="profile"><div className="avatar">{(user.displayName||user.email||'M').slice(0,1).toUpperCase()}</div><div><strong>{user.displayName||user.email}</strong><small>Restaurant owner</small></div><button className="icon-button" onClick={logout} title="Sign out"><LogOut size={16}/></button></div></div></aside>
    {mobileMenu&&<button className="scrim" onClick={()=>setMobileMenu(false)} aria-label="Close menu"/>}
    <main className="main"><header className="topbar"><button className="mobile-menu-btn" onClick={()=>setMobileMenu(true)} aria-label="Open menu"><Menu/></button><div className="breadcrumbs">{restaurant.name}<span>/</span><strong>{pageTitle}</strong></div><div className="top-actions"><span className="live-pill"><span/> LIVE DATA</span><button className="icon-button" title="Refresh" onClick={()=>window.location.reload()}><RefreshCw size={17}/></button><div className="avatar small-avatar">{(user.displayName||user.email||'M').slice(0,1).toUpperCase()}</div></div></header>
    {(error||notice)&&<div className={`app-alert ${error?'error':''}`}>{error||notice}<button onClick={()=>{setError('');setNotice('')}}><X size={15}/></button></div>}
    {page==='Dashboard'&&<DashboardV2 orders={orders} period={period} setPeriod={setPeriod} onAdd={()=>{setForm(emptyForm);setEditingId(null);setPage('Profit calculator')}} onImport={()=>setPage('Import orders')}/> }
    {page==='Import orders'&&<ImportOrders db={db} restaurant={restaurant} user={user} existingOrders={orders} onDone={message=>setNotice(message)}/>}
    {page==='Profit Guard'&&<ProfitGuard/>}
    {page==='Profit calculator'&&<section className="content calculator-content"><div className="welcome-row"><div><p className="eyebrow">ORDER ANALYSIS</p><h1>{editingId?'Edit order':'Profit calculator'}</h1><p className="subheading">Calculate and save the estimated profit from a delivery order.</p></div><button className="secondary-button" onClick={()=>{setForm(emptyForm);setEditingId(null)}}>Reset fields</button></div><div className="notice"><Sparkles size={17}/><span><strong>Start with one order.</strong> Enter amounts from the order details or payout statement.</span></div>
      <div className="calculator-layout"><div className="form-column"><div className="panel form-panel"><div className="form-title"><div className="step-number">01</div><div><h3>Order details</h3><p>Basic information about this order</p></div></div><div className="form-grid"><Field label="Order ID (optional)" type="text" suffix="" hint="Optional reference number from your Swiggy or Zomato order details." value={form.orderId} onChange={v=>update('orderId',v)}/><Field label="Order date" type="date" suffix="" hint="Select the date this customer order was placed." value={form.orderDate} onChange={v=>update('orderDate',v)}/></div><PlatformField value={form.platform} onChange={v=>update('platform',v)}/><Field label="Order value" value={form.orderValue} onChange={v=>update('orderValue',v)} hint="Enter the total order amount before subtracting commissions, taxes, discounts and restaurant costs."/></div>
        <div className="panel form-panel"><div className="form-title"><div className="step-number">02</div><div><h3>Platform deductions</h3><p>Charges deducted by the delivery platform</p></div></div><div className="form-grid"><Field label="Platform commission" value={form.commissionRate} suffix="%" onChange={v=>update('commissionRate',v)} hint={`Enter the platform commission percentage before GST, not a rupee amount. GST is entered separately below. ${money(result.commission)} commission calculated.`}/><Field label="GST on commission" value={form.gstRate} suffix="%" onChange={v=>update('gstRate',v)} hint={`Enter the GST percentage charged on the platform commission. This is calculated separately and is not included in the commission rate. ${money(result.gst)} GST calculated.`}/><Field label="Payment gateway fee" value={form.paymentFee} onChange={v=>update('paymentFee',v)} hint="Enter the payment processing or gateway fee attributable to this order."/><Field label="Advertising cost" value={form.adCost} onChange={v=>update('adCost',v)} hint="Optional. Enter the advertising cost allocated to this order. Leave it blank if there was no ad cost; blank is treated as ₹0."/></div><p className="field-note">Enter platform commission as a percentage before GST. GST on commission is calculated separately using the rate above; do not include GST in the commission percentage.</p></div>
        <div className="panel form-panel"><div className="form-title"><div className="step-number">03</div><div><h3>Restaurant costs</h3><p>Costs paid by your restaurant for this order</p></div></div><div className="form-grid"><Field label="Restaurant-funded discount" value={form.restaurantDiscount} onChange={v=>update('restaurantDiscount',v)} hint="Enter only the discount funded by your restaurant. Do not include discounts paid by Swiggy or Zomato."/><Field label="Packaging cost" value={form.packaging} onChange={v=>update('packaging',v)} hint="Enter the cost of packaging materials used for this order, such as boxes, bags and containers."/><Field label="Ingredient cost" value={form.ingredients} onChange={v=>update('ingredients',v)} hint="Enter the total cost of ingredients actually used to prepare this order. Adjust for the quantities used."/><Field label="Other operating costs" value={form.otherCosts} onChange={v=>update('otherCosts',v)} hint="Add any other cost attributable to this order that is not already included, and avoid counting the same expense twice."/></div><p className="field-note">Only include costs paid by your restaurant. Do not double-count platform-funded discounts.</p></div><button className="primary-button calculate-button" disabled={busy} onClick={saveOrder}><Save size={17}/>{busy?'Saving…':editingId?'Update saved order':'Calculate & save order'}</button></div>
      <aside className="result-column"><div className="result-card"><div className="result-top"><div><span className="result-kicker">ESTIMATED ORDER PROFIT</span><span className="result-platform">{form.platform} order</span></div><div className="result-icon"><Wallet size={19}/></div></div><div className={`profit-number ${result.profit<0?'negative':''}`}>{money(result.profit)}</div><div className="margin-row"><span>Profit margin</span><strong>{result.margin.toFixed(1)}%</strong></div><div className="margin-track"><i style={{width:`${Math.max(0,Math.min(100,result.margin))}%`}}/></div><div className={`result-message ${result.profit<0?'warning':''}`}><span>{profitStatus(result.profit)==='Break-even'?'＝':result.profit<0?<ArrowDownRight size={17}/>:<ArrowUpRight size={17}/>}</span><span>{profitStatus(result.profit)==='Break-even'?'This order is at break-even.':result.profit<0?'This order is currently making a loss.':'This order is generating a positive profit.'}</span></div></div><div className="panel breakdown-panel"><div className="panel-heading"><div><h3>Deduction breakdown</h3><p>Where your order value goes</p></div></div><div className="breakdown-list"><div className="breakdown-line"><span>Order value</span><strong>{money(form.orderValue)}</strong></div>{result.deductions.map(([name,amount])=><div className="breakdown-line deduction" key={name}><span><i/> {name}</span><strong>−{money(amount)}</strong></div>)}<div className="breakdown-line subtotal"><span>After platform & order deductions</span><strong>{money(Number(form.orderValue)-result.platformDeductions)}</strong></div><div className="breakdown-line deduction"><span><i/> Ingredient cost</span><strong>−{money(form.ingredients)}</strong></div><div className="breakdown-line deduction"><span><i/> Other operating costs</span><strong>−{money(form.otherCosts)}</strong></div></div><div className="final-line"><span>Estimated order profit</span><strong className={result.profit<0?'negative':''}>{money(result.profit)}</strong></div><div className="effective-rate"><span>Total costs as % of order value</span><strong>{Number(form.orderValue)>0?((Number(form.orderValue)-result.profit)/Number(form.orderValue)*100).toFixed(1):'0.0'}%</strong></div></div><div className="tip-card"><Sparkles size={17}/><div><strong>Quick insight</strong><p>{result.profit<0?'Review costs and discounts; this order is currently loss-making.':`Estimated profit is ${money(result.profit)} from an order value of ${money(form.orderValue)}.`}</p></div></div><p className="disclaimer">Estimated profit and margin are based only on the costs entered. Ingredient quantities and platform settlement treatment can vary by order; verify against settlement statements and accounting records.</p></aside></div><footer>MarginMate · Live order calculator <span>Changes are saved only when you select Calculate & save order.</span></footer></section>}
    {page==='Order history'&&<section className="content"><div className="welcome-row"><div><p className="eyebrow">YOUR RECORDS</p><h1>Order history</h1><p className="subheading">Search and manage the orders saved to your restaurant workspace.</p></div><button className="primary-button" onClick={()=>{setForm(emptyForm);setEditingId(null);setPage('Profit calculator')}}><Plus size={17}/> Add an order</button></div><div className="panel orders-panel"><div className="history-search"><Search size={17}/><input placeholder="Search order ID or platform…" value={search} onChange={e=>setSearch(e.target.value)}/></div><OrdersTable orders={filteredHistory} onEdit={editOrder} onDelete={removeOrder}/></div><footer>{orders.length} total saved orders <span>Only authorised workspace members can access these records.</span></footer></section>}
    {page==='Settings'&&<section className="content"><div className="welcome-row"><div><p className="eyebrow">WORKSPACE</p><h1>Settings</h1><p className="subheading">Your restaurant profile and account.</p></div></div><div className="panel form-panel settings-panel"><div className="form-title"><div className="step-number"><Store size={16}/></div><div><h3>{restaurant.name}</h3><p>{restaurant.restaurantType} · {restaurant.city||'Location not set'}</p></div></div><p><strong>Owner:</strong> {restaurant.ownerName}</p><p><strong>Outlets:</strong> {restaurant.outletCount}</p><p><strong>Delivery platforms:</strong> {restaurant.primaryPlatform}</p><p><strong>Signed in as:</strong> {user.email}</p><button className="secondary-button" onClick={logout}><LogOut size={16}/> Sign out</button></div></section>}
    </main></div>
}

function OrdersTable({orders,onEdit,onDelete}) { return <div className="table-scroll"><table><thead><tr><th>ORDER</th><th>PLATFORM</th><th>ORDER VALUE</th><th>EST. PROFIT</th><th>MARGIN</th><th>STATUS</th><th>ACTIONS</th></tr></thead><tbody>{orders.length?orders.map(o=><tr key={o.id}><td><strong>{o.orderId||o.id.slice(0,8)}</strong><small>{dateLabel(o.orderDate)}</small></td><td><Platform name={o.platform}/></td><td>{money(o.orderValue)}</td><td className={Number(o.profit)<0?'negative':'positive'}>{money(o.profit)}</td><td>{Number(o.margin||0).toFixed(1)}%</td><td><span className={`status ${profitStatus(o.profit)==='Loss'?'loss':profitStatus(o.profit)==='Break-even'?'break-even':''}`}>{profitStatus(o.profit)}</span></td><td><div className="table-actions"><button title="Edit" onClick={()=>onEdit(o)}><Settings2 size={14}/></button><button title="Delete" onClick={()=>onDelete(o.id)}><Trash2 size={14}/></button></div></td></tr>):<tr><td colSpan="7"><EmptyState title="No orders found" text="Add an order using the profit calculator. Your saved orders will appear here."/></td></tr>}</tbody></table></div> }
function EmptyState({title,text}) { return <div className="empty-state"><div><ReceiptText size={22}/></div><strong>{title}</strong><p>{text}</p></div> }
function friendlyError(e) { const code=e?.code||'';if(code.includes('auth/email-already-in-use'))return 'An account already exists with this email. Try signing in.';if(code.includes('auth/invalid-credential')||code.includes('auth/wrong-password'))return 'Email or password is incorrect.';if(code.includes('auth/weak-password'))return 'Choose a stronger password with at least 8 characters.';if(code.includes('auth/invalid-email'))return 'Enter a valid email address.';if(code.includes('permission-denied'))return 'Permission denied. Check that the Firestore security rules have been published.';if(code.includes('auth/too-many-requests'))return 'Too many attempts. Please wait and try again.';return e?.message||'Something went wrong. Please try again.' }
export default App