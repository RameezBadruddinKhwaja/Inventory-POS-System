import type { VercelRequest, VercelResponse } from '@vercel/node'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Credentials', 'true')
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS')
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization'
  )

  if (req.method === 'OPTIONS') {
    res.status(200).end()
    return
  }

  try {
    const authHeader = req.headers.authorization
    if (!authHeader) {
      return res.status(401).json({ error: 'Unauthorized' })
    }

    const token = authHeader.replace('Bearer ', '')
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)

    if (authError || !user) {
      return res.status(401).json({ error: 'Invalid token' })
    }

    if (req.method === 'GET' && req.url === '/api/reports/sales-summary') {
      return await getSalesSummary(req, res)
    }

    if (req.method === 'GET' && req.url === '/api/reports/top-selling') {
      return await getTopSellingItems(req, res)
    }

    if (req.method === 'GET' && req.url === '/api/reports/low-stock') {
      return await getLowStockItems(req, res)
    }

    if (req.method === 'GET' && req.url === '/api/reports/profit-analysis') {
      return await getProfitAnalysis(req, res)
    }

    if (req.method === 'GET' && req.url === '/api/reports/sales-trend') {
      return await getSalesTrend(req, res)
    }

    return res.status(404).json({ error: 'Not found' })
  } catch (error: any) {
    console.error('Reports API Error:', error)
    return res.status(500).json({ error: error.message })
  }
}

async function getSalesSummary(req: VercelRequest, res: VercelResponse) {
  try {
    const { store_id, start_date, end_date } = req.query

    let query = supabase
      .from('daily_sales_summary')
      .select('*')
      .order('sale_date', { ascending: false })

    if (store_id) {
      query = query.eq('store_id', store_id as string)
    }

    if (start_date) {
      query = query.gte('sale_date', start_date as string)
    }

    if (end_date) {
      query = query.lte('sale_date', end_date as string)
    }

    const { data, error } = await query

    if (error) throw new Error(error.message)

    return res.status(200).json({ summary: data })
  } catch (error: any) {
    return res.status(500).json({ error: error.message })
  }
}

async function getTopSellingItems(req: VercelRequest, res: VercelResponse) {
  try {
    const { store_id, start_date, end_date, limit = 10 } = req.query

    let query = supabase
      .from('sales')
      .select('items, created_at, store_id')
      .eq('payment_status', 'completed')

    if (store_id) {
      query = query.eq('store_id', store_id as string)
    }

    if (start_date) {
      query = query.gte('created_at', start_date as string)
    }

    if (end_date) {
      query = query.lte('created_at', end_date as string)
    }

    const { data: sales, error } = await query

    if (error) throw new Error(error.message)

    // Aggregate items
    const itemStats = new Map()

    sales?.forEach((sale: any) => {
      const items = sale.items as any[]
      items.forEach((item) => {
        const existing = itemStats.get(item.item_id) || {
          item_id: item.item_id,
          total_quantity: 0,
          total_revenue: 0,
        }

        existing.total_quantity += item.quantity
        existing.total_revenue += item.total || (item.quantity * item.unit_price)

        itemStats.set(item.item_id, existing)
      })
    })

    // Get item details
    const itemIds = Array.from(itemStats.keys())
    const { data: items } = await supabase
      .from('items')
      .select('id, name, sku')
      .in('id', itemIds)

    // Combine data
    const topItems = Array.from(itemStats.values())
      .map((stat: any) => {
        const item = items?.find((i) => i.id === stat.item_id)
        return {
          ...stat,
          item_name: item?.name || 'Unknown',
          sku: item?.sku || 'N/A',
        }
      })
      .sort((a, b) => b.total_quantity - a.total_quantity)
      .slice(0, Number(limit))

    return res.status(200).json({ top_items: topItems })
  } catch (error: any) {
    return res.status(500).json({ error: error.message })
  }
}

async function getLowStockItems(req: VercelRequest, res: VercelResponse) {
  try {
    const { store_id } = req.query

    let query = supabase
      .from('stock_levels')
      .select('*')
      .eq('needs_reorder', true)
      .order('current_stock', { ascending: true })

    if (store_id) {
      query = query.eq('store_id', store_id as string)
    }

    const { data, error } = await query

    if (error) throw new Error(error.message)

    return res.status(200).json({ low_stock_items: data })
  } catch (error: any) {
    return res.status(500).json({ error: error.message })
  }
}

async function getProfitAnalysis(req: VercelRequest, res: VercelResponse) {
  try {
    const { store_id, start_date, end_date } = req.query

    let query = supabase
      .from('sales')
      .select('items, subtotal, total, created_at, store_id')
      .eq('payment_status', 'completed')

    if (store_id) {
      query = query.eq('store_id', store_id as string)
    }

    if (start_date) {
      query = query.gte('created_at', start_date as string)
    }

    if (end_date) {
      query = query.lte('created_at', end_date as string)
    }

    const { data: sales, error } = await query

    if (error) throw new Error(error.message)

    let totalRevenue = 0
    let totalCost = 0
    let totalProfit = 0

    // Get item costs
    const allItemIds = new Set<string>()
    sales?.forEach((sale: any) => {
      const items = sale.items as any[]
      items.forEach((item) => allItemIds.add(item.item_id))
    })

    const { data: itemsData } = await supabase
      .from('items')
      .select('id, cost_price')
      .in('id', Array.from(allItemIds))

    const itemCosts = new Map(itemsData?.map((i) => [i.id, i.cost_price]) || [])

    sales?.forEach((sale: any) => {
      const items = sale.items as any[]
      totalRevenue += sale.total

      items.forEach((item) => {
        const costPrice = itemCosts.get(item.item_id) || 0
        const itemCost = costPrice * item.quantity
        totalCost += itemCost
      })
    })

    totalProfit = totalRevenue - totalCost
    const profitMargin = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0

    return res.status(200).json({
      profit_analysis: {
        total_revenue: totalRevenue,
        total_cost: totalCost,
        total_profit: totalProfit,
        profit_margin: profitMargin,
        transaction_count: sales?.length || 0,
      }
    })
  } catch (error: any) {
    return res.status(500).json({ error: error.message })
  }
}

async function getSalesTrend(req: VercelRequest, res: VercelResponse) {
  try {
    const { store_id, days = 30 } = req.query

    const startDate = new Date()
    startDate.setDate(startDate.getDate() - Number(days))

    let query = supabase
      .from('daily_sales_summary')
      .select('*')
      .gte('sale_date', startDate.toISOString().split('T')[0])
      .order('sale_date', { ascending: true })

    if (store_id) {
      query = query.eq('store_id', store_id as string)
    }

    const { data, error } = await query

    if (error) throw new Error(error.message)

    return res.status(200).json({ sales_trend: data })
  } catch (error: any) {
    return res.status(500).json({ error: error.message })
  }
}
