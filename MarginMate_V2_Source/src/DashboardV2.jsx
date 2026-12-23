import { useMemo } from 'react'
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  FileUp,
  Lightbulb,
  Plus,
  ReceiptText,
  TrendingUp,
  Wallet,
} from 'lucide-react'

const money = value => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
}).format(Number(value) || 0)

function Stat({ title, value, icon: Icon, note, tone = '' }) {
  return (
    <div className="stat-card v2-stat">
      <div className="stat-top">
        <span>{title}</span>
        <div className="stat-icon"><Icon size={18} /></div>
      </div>
      <strong className={`stat-value ${tone}`}>{value}</strong>
      <div className="stat-change"><span>{note}</span></div>
    </div>
  )
}

function LineChart({ orders }) {
  const points = useMemo(() => {
    const map = new Map()
    orders.forEach(order => {
      const key = order.orderDate || 'Undated'
      const current = map.get(key) || { revenue: 0, profit: 0 }
      current.revenue += Number(order.orderValue) || 0
      current.profit += Number(order.profit) || 0
      map.set(key, current)
    })
    return [...map.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-14)
  }, [orders])

  if (!points.length) {
    return <div className="v2-empty">Import or save orders to see your profitability trend.</div>
  }

  const max = Math.max(1, ...points.map(([, value]) => Math.max(value.revenue, value.profit, 0)))
  const coordinates = key => points.map(([, value], index) => {
    const x = points.length === 1 ? 50 : index / (points.length - 1) * 100
    const y = 94 - (Math.max(0, value[key]) / max) * 82
    return `${x},${y}`
  }).join(' ')

  return (
    <div className="v2-line-chart">
      <div className="chart-legend">
        <span><i className="revenue-key" /> Revenue</span>
        <span><i className="profit-key" /> Estimated contribution</span>
      </div>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="Revenue and estimated contribution trend">
        <line x1="0" y1="12" x2="100" y2="12" />
        <line x1="0" y1="52" x2="100" y2="52" />
        <line x1="0" y1="94" x2="100" y2="94" />
        <polyline className="revenue-line" points={coordinates('revenue')} />
        <polyline className="profit-line" points={coordinates('profit')} />
      </svg>
      <div className="chart-dates">
        <span>{points[0][0]}</span>
        <span>{points[points.length - 1][0]}</span>
      </div>
    </div>
  )
}

function ExpenseDonut({ costs }) {
  const palette = ['#6078e8', '#19a47a', '#e5a13a', '#8b6bd6', '#94a3b8']
  const total = costs.reduce((sum, cost) => sum + Math.max(0, Number(cost.value) || 0), 0)
  let cursor = 0
  const segments = costs.map((cost, index) => {
    const value = Math.max(0, Number(cost.value) || 0)
    const start = cursor
    cursor += total > 0 ? value / total * 100 : 0
    return { ...cost, color: palette[index % palette.length], start, end: cursor, share: total > 0 ? value / total * 100 : 0 }
  }).filter(segment => segment.value > 0)

  if (!total) {
    return <div className="v2-empty">Recorded expense data will appear here after you import or save orders.</div>
  }

  const gradient = segments.map(segment => `${segment.color} ${segment.start}% ${segment.end}%`).join(', ')

  return (
    <div className="expense-donut-layout">
      <div className="expense-donut" style={{ background: `conic-gradient(${gradient})` }} role="img" aria-label={`Expense distribution totalling ${money(total)}`}>
        <div className="expense-donut-hole">
          <span>Total recorded costs</span>
          <strong>{money(total)}</strong>
        </div>
      </div>
      <div className="expense-donut-legend">
        {segments.map(segment => (
          <div className="expense-legend-row" key={segment.name}>
            <span className="expense-legend-label"><i style={{ background: segment.color }} />{segment.name}</span>
            <span className="expense-legend-value">{segment.share.toFixed(1)}% <small>{money(segment.value)}</small></span>
          </div>
        ))}
      </div>
    </div>
  )
}

function InsightCard({ insight }) {
  return (
    <article className={`business-insight ${insight.type}`}>
      <div className="business-insight-heading">
        <span className="business-insight-dot" />
        <strong>{insight.title}</strong>
      </div>
      <p>{insight.description}</p>
    </article>
  )
}

export default function DashboardV2({ orders = [], period, setPeriod, onAdd, onImport }) {
  const periodDays = Math.max(1, Number(period) || 30)

  const filtered = useMemo(() => {
    const cutoff = new Date()
    cutoff.setDate(cutoff.getDate() - periodDays)
    return orders.filter(order => {
      if (!order.orderDate) return true
      const date = new Date(`${order.orderDate}T23:59:59`)
      return !Number.isNaN(date.getTime()) && date > cutoff
    })
  }, [orders, periodDays])

  const data = useMemo(() => {
    const revenue = filtered.reduce((sum, order) => sum + (Number(order.orderValue) || 0), 0)
    const contribution = filtered.reduce((sum, order) => sum + (Number(order.profit) || 0), 0)
    const expenses = filtered.reduce((sum, order) => {
      return sum + Math.max(0, (Number(order.orderValue) || 0) - (Number(order.profit) || 0))
    }, 0)
    const incomplete = filtered.filter(order =>
      order.profitBasis === 'partial-estimate' ||
      order.costCompleteness === 'partial-missing-costs'
    ).length
    const lossOrders = filtered.filter(order => Number(order.profit) < 0).length

    return {
      revenue,
      profit: contribution,
      expenses,
      count: filtered.length,
      margin: revenue > 0 ? contribution / revenue * 100 : 0,
      incomplete,
      lossOrders,
    }
  }, [filtered])

  const platforms = useMemo(() => ['Swiggy', 'Zomato', 'Direct'].map(name => {
    const platformOrders = filtered.filter(order => (order.platform || 'Direct') === name)
    const revenue = platformOrders.reduce((sum, order) => sum + (Number(order.orderValue) || 0), 0)
    const profit = platformOrders.reduce((sum, order) => sum + (Number(order.profit) || 0), 0)
    return {
      name,
      orders: platformOrders,
      revenue,
      profit,
      margin: revenue > 0 ? profit / revenue * 100 : 0,
    }
  }), [filtered])

  const costs = useMemo(() => [
    {
      name: 'Ingredients',
      value: filtered.reduce((sum, order) => sum + (Number(order.ingredients) || 0), 0),
    },
    {
      name: 'Platform commission + GST',
      value: filtered.reduce((sum, order) => sum + (Number(order.commission) || 0) + (Number(order.gst) || 0), 0),
    },
    {
      name: 'Discounts',
      value: filtered.reduce((sum, order) => sum + (Number(order.restaurantDiscount) || 0), 0),
    },
    {
      name: 'Packaging',
      value: filtered.reduce((sum, order) => sum + (Number(order.packaging) || 0), 0),
    },
    {
      name: 'Other entered costs',
      value: filtered.reduce((sum, order) => sum + (Number(order.paymentFee) || 0) + (Number(order.adCost) || 0) + (Number(order.otherCosts) || 0), 0),
    },
  ], [filtered])

  const maxCost = Math.max(1, ...costs.map(cost => cost.value))

  const insights = useMemo(() => {
    if (!data.count) {
      return [{
        title: 'Start with your order data',
        description: 'Import an order report or save orders in the calculator. MarginMate will use those records to surface business observations.',
        type: 'info',
      }]
    }

    const generated = []
    const bestPlatform = platforms
      .filter(platform => platform.orders.length > 0 && platform.revenue > 0)
      .sort((a, b) => b.margin - a.margin)[0]
    const discountCost = costs.find(cost => cost.name === 'Discounts')?.value || 0
    const largestCost = [...costs].filter(cost => cost.value > 0).sort((a, b) => b.value - a.value)[0]

    if (data.lossOrders > 0) {
      generated.push({
        title: `${data.lossOrders} loss-making order${data.lossOrders === 1 ? '' : 's'} detected`,
        description: 'These orders have negative estimated contribution based on the costs recorded. Review their discounts, platform charges and ingredient costs.',
        type: 'warning',
      })
    }

    if (data.margin < 10) {
      generated.push({
        title: 'Contribution margin is below 10%',
        description: `Your weighted recorded contribution margin is ${data.margin.toFixed(1)}%. Review deductions and costs before changing prices.`,
        type: 'warning',
      })
    } else {
      generated.push({
        title: 'Your recorded contribution margin',
        description: `Your weighted contribution margin for this period is ${data.margin.toFixed(1)}%. Compare it with previous periods to understand whether performance is improving.`,
        type: 'success',
      })
    }

    if (bestPlatform) {
      generated.push({
        title: `${bestPlatform.name} has the highest recorded platform margin`,
        description: `Its estimated contribution margin is ${bestPlatform.margin.toFixed(1)}% across ${bestPlatform.orders.length} recorded order${bestPlatform.orders.length === 1 ? '' : 's'}. This comparison reflects only the costs currently recorded.`,
        type: 'success',
      })
    }

    if (discountCost > 0 && data.revenue > 0) {
      const discountShare = discountCost / data.revenue * 100
      generated.push({
        title: 'Review restaurant-funded discounts',
        description: `Recorded discounts equal ${discountShare.toFixed(1)}% of order revenue (${money(discountCost)} in this period). Check whether these offers are generating enough contribution.`,
        type: discountShare >= 10 ? 'warning' : 'info',
      })
    }

    if (largestCost) {
      generated.push({
        title: `${largestCost.name} is your largest recorded cost`,
        description: `${money(largestCost.value)} is recorded in this category. Confirm that all relevant costs are included and allocated consistently.`,
        type: 'info',
      })
    }

    if (data.incomplete > 0) {
      generated.push({
        title: `${data.incomplete} order${data.incomplete === 1 ? '' : 's'} have incomplete cost information`,
        description: 'Their contribution figures are partial estimates. Add the missing cost details before using them for pricing decisions.',
        type: 'warning',
      })
    }

    return generated.slice(0, 5)
  }, [data, platforms, costs])

  return (
    <section className="content v2-page">
      <div className="welcome-row">
        <div>
          <p className="eyebrow">RESTAURANT PERFORMANCE</p>
          <h1>Your business at a glance</h1>
          <p className="subheading">Understand revenue, recorded costs and estimated contribution in one place.</p>
        </div>
        <div className="v2-header-actions">
          <button className="secondary-button" onClick={onImport}><FileUp size={16} /> Import CSV</button>
          <button className="primary-button" onClick={onAdd}><Plus size={16} /> Add order</button>
        </div>
      </div>

      <div className="v2-filter-row">
        <span>{data.count} orders analysed</span>
        <select className="select-button" value={period} onChange={event => setPeriod(event.target.value)} aria-label="Dashboard date range">
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
          <option value="90">Last 90 days</option>
          <option value="365">Last 12 months</option>
        </select>
      </div>

      <div className="stats-grid">
        <Stat title="Order revenue" value={money(data.revenue)} icon={Wallet} note="Recorded order values" />
        <Stat title="Estimated contribution" value={money(data.profit)} icon={TrendingUp} note="After recorded costs" tone={data.profit < 0 ? 'negative' : ''} />
        <Stat title="Contribution margin" value={`${data.margin.toFixed(1)}%`} icon={Activity} note="Weighted by order value" />
        <Stat title="Orders analysed" value={data.count.toLocaleString('en-IN')} icon={ReceiptText} note="In selected period" />
      </div>

      <section className="business-insights-section" aria-labelledby="business-insights-title">
        <div className="business-insights-title-row">
          <div className="business-insights-title-icon"><Lightbulb size={19} /></div>
          <div>
            <h2 id="business-insights-title">Business insights</h2>
            <p>Observations generated from your recorded orders</p>
          </div>
        </div>
        <div className="business-insights-grid">
          {insights.map((insight, index) => <InsightCard key={`${insight.title}-${index}`} insight={insight} />)}
        </div>
      </section>

      <div className="v2-dashboard-grid">
        <div className="panel v2-chart-panel">
          <div className="panel-heading"><div><h3>Revenue & contribution trend</h3><p>Daily totals from available order records</p></div></div>
          <LineChart orders={filtered} />
        </div>
        <div className="panel">
          <div className="panel-heading"><div><h3>Recorded expense mix</h3><p>Costs captured in imported and manual orders</p></div></div>
          <ExpenseDonut costs={costs} />
          <p className="v2-muted">Percentages show each recorded cost category as a share of the expenses captured in MarginMate. Missing costs are not included.</p>
        </div>
      </div>

      <div className="v2-dashboard-grid lower">
        <div className="panel">
          <div className="panel-heading"><div><h3>Platform performance</h3><p>Compare recorded sales and estimated contribution</p></div></div>
          <div className="platform-comparison">
            {platforms.map(platform => (
              <div className="platform-row" key={platform.name}>
                <div>
                  <strong>{platform.name}</strong>
                  <small>{platform.orders.length} orders · {money(platform.revenue)} revenue</small>
                </div>
                <div>
                  <strong className={platform.profit < 0 ? 'negative' : ''}>{money(platform.profit)}</strong>
                  <small>{platform.revenue > 0 ? `${platform.margin.toFixed(1)}% contribution margin` : 'No recorded orders'}</small>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="panel insight-panel">
          <div className="insight-icon"><Lightbulb size={19} /></div>
          <h3>Data quality</h3>
          <p>{data.incomplete > 0
            ? `${data.incomplete} order(s) have incomplete cost information. Their contribution figures are partial estimates.`
            : data.count > 0
              ? 'No incomplete-cost flags were found in these records. This does not confirm that every possible restaurant expense has been included.'
              : 'Import or save orders to review data completeness.'}</p>
          {data.lossOrders > 0 && <div className="v2-warning">{data.lossOrders} order(s) have negative estimated contribution based on the recorded costs.</div>}
        </div>
      </div>

      <div className="v2-footer-note">These figures are estimates based on saved and imported records, not verified settlement statements or accounting net profit.</div>
    </section>
  )
}
