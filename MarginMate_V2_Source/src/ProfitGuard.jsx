import { useMemo, useState } from 'react'
import { ShieldCheck, Info, TrendingUp } from 'lucide-react'

const money = n => new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2}).format(Number.isFinite(Number(n))?Number(n):0)
const num = v => Math.max(0,Number(v)||0)

export default function ProfitGuard(){
  const [price,setPrice]=useState('250'),[commission,setCommission]=useState('20'),[gst,setGst]=useState('18'),[discount,setDiscount]=useState('20'),[ingredients,setIngredients]=useState('90'),[packaging,setPackaging]=useState('10'),[payment,setPayment]=useState('0'),[other,setOther]=useState('0'),[target,setTarget]=useState('15')
  const p=num(price), c=num(commission)/100, g=num(gst)/100, d=num(discount)/100
  // Assumption: restaurant-funded discount reduces the commissionable selling amount.
  const discounted=p*(1-d), commissionCost=p*c, gstCost=commissionCost*g
  const costs=commissionCost+gstCost+num(payment)+num(ingredients)+num(packaging)+num(other)
  const contribution=discounted-costs, margin=discounted>0?contribution/discounted*100:0
  const variableRate=c*(1+g)
  const fixedCosts=num(payment)+num(ingredients)+num(packaging)+num(other)
  const maxDiscount=p>0&&variableRate<1?Math.max(0,Math.min(100,(1-variableRate-fixedCosts/p)*100)):0
  const targetPrice=useMemo(()=>{
    const m=Math.min(95,num(target))/100
    return variableRate<1?(fixedCosts/(1-variableRate-m)):Infinity
  },[fixedCosts,variableRate,target])
  const fields=[['Menu price (₹)',price,setPrice],['Commission (%)',commission,setCommission],['GST on commission (%)',gst,setGst],['Proposed discount (%)',discount,setDiscount],['Ingredient cost (₹)',ingredients,setIngredients],['Packaging (₹)',packaging,setPackaging],['Payment fee (₹)',payment,setPayment],['Other costs (₹)',other,setOther]]
  return <section className="content v2-page">
    <div className="welcome-row"><div><p className="eyebrow">PRICING DECISIONS</p><h1>Profit Guard</h1><p className="subheading">Check whether a discount or selling price leaves enough contribution.</p></div><div className="v2-tag"><ShieldCheck size={16}/> Scenario simulator</div></div>
    <div className="v2-note"><Info size={17}/><span>Enter costs for one dish/order. This is a scenario estimate, not a verified settlement or full net-profit calculation.</span></div>
    <div className="guard-layout"><div className="panel guard-form"><div className="panel-heading"><div><h3>Test a promotion</h3><p>Change the assumptions to simulate an offer.</p></div></div><div className="v2-fields">{fields.map(([label,value,set])=><label className="v2-field" key={label}><span>{label}</span><input type="number" min="0" step="0.01" value={value} onChange={e=>set(e.target.value)}/></label>)}</div><label className="v2-field target-field"><span>Target contribution margin (%)</span><input type="number" min="0" max="95" value={target} onChange={e=>setTarget(e.target.value)}/></label></div>
      <div className="guard-results"><div className={`guard-hero ${contribution<0?'is-loss':''}`}><span>ESTIMATED CONTRIBUTION AFTER DISCOUNT</span><strong>{money(contribution)}</strong><small>{discounted>0?`${margin.toFixed(1)}% contribution margin on discounted selling price`:'Enter a menu price to calculate'}</small><b>{contribution<0?'This offer loses money':contribution===0?'This offer is at break-even':'This offer remains contribution-positive'}</b></div>
        <div className="panel guard-metrics"><div className="guard-metric"><span>Customer price after discount</span><strong>{money(discounted)}</strong></div><div className="guard-metric"><span>Platform commission + GST</span><strong>{money(commissionCost+gstCost)}</strong></div><div className="guard-metric"><span>Other entered costs</span><strong>{money(fixedCosts)}</strong></div><div className="guard-metric highlight"><span>Maximum break-even discount*</span><strong>{maxDiscount.toFixed(1)}%</strong></div><div className="guard-metric"><span>Price for {num(target)}% target margin*</span><strong>{Number.isFinite(targetPrice)&&targetPrice>0?money(targetPrice):'Not achievable'}</strong></div></div>
        <div className="v2-note"><TrendingUp size={17}/><span>*Break-even and target-price calculations assume commission and GST are calculated on the menu price before discount, matching the current MarginMate calculator. Verify the actual commission base and any fixed platform fees against your contract/settlement report.</span></div>
      </div></div>
  </section>
}
