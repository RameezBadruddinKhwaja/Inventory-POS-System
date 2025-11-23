import type { VercelRequest, VercelResponse } from '@vercel/node'
import { createClient } from '@supabase/supabase-js'
import { saleSchema } from '@/lib/validations'
import { generateInvoiceNumber } from '@/lib/utils'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Credentials', 'true')
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT')
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization'
  )

  if (req.method === 'OPTIONS') {
    res.status(200).end()
    return
  }

  try {
    // Verify authentication
    const authHeader = req.headers.authorization
    if (!authHeader) {
      return res.status(401).json({ error: 'Unauthorized' })
    }

    const token = authHeader.replace('Bearer ', '')
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)

    if (authError || !user) {
      return res.status(401).json({ error: 'Invalid token' })
    }

    // Route handlers
    if (req.method === 'POST' && req.url === '/api/pos/sale') {
      return await createSale(req, res, user.id)
    }

    if (req.method === 'GET' && req.url?.startsWith('/api/pos/sales')) {
      return await getSales(req, res)
    }

    if (req.method === 'GET' && req.url?.startsWith('/api/pos/sale/')) {
      const saleId = req.url.split('/').pop()
      return await getSaleById(req, res, saleId!)
    }

    return res.status(404).json({ error: 'Not found' })
  } catch (error: any) {
    console.error('POS API Error:', error)
    return res.status(500).json({ error: error.message })
  }
}

async function createSale(req: VercelRequest, res: VercelResponse, userId: string) {
  try {
    // Validate request body
    const validatedData = saleSchema.parse(req.body)

    // Calculate totals
    let subtotal = 0
    let taxAmount = 0

    const items = validatedData.items.map((item) => {
      const itemSubtotal = item.quantity * item.unit_price
      const discount = itemSubtotal * (item.discount / 100)
      const afterDiscount = itemSubtotal - discount

      subtotal += itemSubtotal

      return {
        ...item,
        subtotal: itemSubtotal,
        discount_amount: discount,
        total: afterDiscount,
      }
    })

    // Get tax rate from items
    const { data: itemsData } = await supabase
      .from('items')
      .select('id, tax_rate')
      .in('id', validatedData.items.map(i => i.item_id))

    if (itemsData) {
      items.forEach((item, index) => {
        const itemData = itemsData.find(i => i.id === item.item_id)
        if (itemData && itemData.tax_rate) {
          const itemTax = (item.total * itemData.tax_rate) / 100
          taxAmount += itemTax
        }
      })
    }

    const total = subtotal - (subtotal * 0) + taxAmount // Can add global discount here

    // Generate invoice number
    const invoiceNumber = generateInvoiceNumber()

    // Create sale
    const { data: sale, error: saleError } = await supabase
      .from('sales')
      .insert({
        invoice_number: invoiceNumber,
        store_id: validatedData.store_id,
        user_id: userId,
        customer_name: validatedData.customer_name || null,
        customer_email: validatedData.customer_email || null,
        customer_phone: validatedData.customer_phone || null,
        subtotal,
        tax_amount: taxAmount,
        discount_amount: 0,
        total,
        payment_method: validatedData.payment_method,
        payment_status: 'completed',
        notes: validatedData.notes || null,
        items: items as any,
      })
      .select()
      .single()

    if (saleError) {
      throw new Error(saleError.message)
    }

    // Create stock movements for each item
    const stockMovements = validatedData.items.map((item) => ({
      item_id: item.item_id,
      store_id: validatedData.store_id,
      quantity: -item.quantity, // Negative for sales
      movement_type: 'out',
      reference_type: 'sale',
      reference_id: sale.id,
      user_id: userId,
    }))

    const { error: movementError } = await supabase
      .from('stock_movements')
      .insert(stockMovements)

    if (movementError) {
      console.error('Stock movement error:', movementError)
      // Note: In production, you might want to rollback the sale or use a transaction
    }

    // Update batch quantities
    for (const item of validatedData.items) {
      const { data: batches } = await supabase
        .from('batches')
        .select('*')
        .eq('item_id', item.item_id)
        .eq('store_id', validatedData.store_id)
        .gt('quantity', 0)
        .order('created_at', { ascending: true })

      if (batches && batches.length > 0) {
        let remainingQuantity = item.quantity

        for (const batch of batches) {
          if (remainingQuantity <= 0) break

          const deductQuantity = Math.min(batch.quantity, remainingQuantity)

          await supabase
            .from('batches')
            .update({ quantity: batch.quantity - deductQuantity })
            .eq('id', batch.id)

          remainingQuantity -= deductQuantity
        }
      }
    }

    return res.status(201).json({
      success: true,
      sale,
      message: 'Sale created successfully'
    })
  } catch (error: any) {
    console.error('Create sale error:', error)
    return res.status(400).json({ error: error.message })
  }
}

async function getSales(req: VercelRequest, res: VercelResponse) {
  try {
    const { store_id, start_date, end_date, limit = 50 } = req.query

    let query = supabase
      .from('sales')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(Number(limit))

    if (store_id) {
      query = query.eq('store_id', store_id as string)
    }

    if (start_date) {
      query = query.gte('created_at', start_date as string)
    }

    if (end_date) {
      query = query.lte('created_at', end_date as string)
    }

    const { data, error } = await query

    if (error) {
      throw new Error(error.message)
    }

    return res.status(200).json({ sales: data })
  } catch (error: any) {
    return res.status(500).json({ error: error.message })
  }
}

async function getSaleById(req: VercelRequest, res: VercelResponse, saleId: string) {
  try {
    const { data, error } = await supabase
      .from('sales')
      .select('*, stores(name), users(full_name)')
      .eq('id', saleId)
      .single()

    if (error) {
      throw new Error(error.message)
    }

    return res.status(200).json({ sale: data })
  } catch (error: any) {
    return res.status(404).json({ error: 'Sale not found' })
  }
}
