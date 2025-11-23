import type { VercelRequest, VercelResponse } from '@vercel/node'
import { createClient } from '@supabase/supabase-js'
import { supplierSchema, purchaseOrderSchema } from '@/lib/validations'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export default async function handler(req: VercelRequest, res: VercelResponse) {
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
    const authHeader = req.headers.authorization
    if (!authHeader) {
      return res.status(401).json({ error: 'Unauthorized' })
    }

    const token = authHeader.replace('Bearer ', '')
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)

    if (authError || !user) {
      return res.status(401).json({ error: 'Invalid token' })
    }

    // Suppliers routes
    if (req.method === 'GET' && req.url === '/api/suppliers') {
      return await getSuppliers(req, res)
    }

    if (req.method === 'POST' && req.url === '/api/suppliers') {
      return await createSupplier(req, res)
    }

    if (req.method === 'PUT' && req.url?.startsWith('/api/suppliers/')) {
      const supplierId = req.url.split('/').pop()
      return await updateSupplier(req, res, supplierId!)
    }

    // Purchase orders routes
    if (req.method === 'GET' && req.url === '/api/suppliers/purchase-orders') {
      return await getPurchaseOrders(req, res)
    }

    if (req.method === 'POST' && req.url === '/api/suppliers/purchase-orders') {
      return await createPurchaseOrder(req, res)
    }

    if (req.method === 'PUT' && req.url?.includes('/purchase-orders/')) {
      const poId = req.url.split('/').pop()
      return await updatePurchaseOrder(req, res, poId!)
    }

    if (req.method === 'POST' && req.url?.includes('/purchase-orders/') && req.url?.includes('/receive')) {
      const poId = req.url.split('/')[3]
      return await receivePurchaseOrder(req, res, poId, user.id)
    }

    return res.status(404).json({ error: 'Not found' })
  } catch (error: any) {
    console.error('Suppliers API Error:', error)
    return res.status(500).json({ error: error.message })
  }
}

async function getSuppliers(req: VercelRequest, res: VercelResponse) {
  try {
    const { is_active = 'true' } = req.query

    let query = supabase
      .from('suppliers')
      .select('*')
      .order('name', { ascending: true })

    if (is_active !== 'all') {
      query = query.eq('is_active', is_active === 'true')
    }

    const { data, error } = await query

    if (error) throw new Error(error.message)

    return res.status(200).json({ suppliers: data })
  } catch (error: any) {
    return res.status(500).json({ error: error.message })
  }
}

async function createSupplier(req: VercelRequest, res: VercelResponse) {
  try {
    const validatedData = supplierSchema.parse(req.body)

    const { data, error } = await supabase
      .from('suppliers')
      .insert([validatedData])
      .select()
      .single()

    if (error) throw new Error(error.message)

    return res.status(201).json({ supplier: data, message: 'Supplier created successfully' })
  } catch (error: any) {
    return res.status(400).json({ error: error.message })
  }
}

async function updateSupplier(req: VercelRequest, res: VercelResponse, supplierId: string) {
  try {
    const validatedData = supplierSchema.partial().parse(req.body)

    const { data, error } = await supabase
      .from('suppliers')
      .update(validatedData)
      .eq('id', supplierId)
      .select()
      .single()

    if (error) throw new Error(error.message)

    return res.status(200).json({ supplier: data, message: 'Supplier updated successfully' })
  } catch (error: any) {
    return res.status(400).json({ error: error.message })
  }
}

async function getPurchaseOrders(req: VercelRequest, res: VercelResponse) {
  try {
    const { store_id, status } = req.query

    let query = supabase
      .from('purchase_orders')
      .select('*, suppliers(name), stores(name)')
      .order('created_at', { ascending: false })

    if (store_id) {
      query = query.eq('store_id', store_id as string)
    }

    if (status) {
      query = query.eq('status', status as string)
    }

    const { data, error } = await query

    if (error) throw new Error(error.message)

    return res.status(200).json({ purchase_orders: data })
  } catch (error: any) {
    return res.status(500).json({ error: error.message })
  }
}

async function createPurchaseOrder(req: VercelRequest, res: VercelResponse) {
  try {
    const validatedData = purchaseOrderSchema.parse(req.body)

    // Calculate totals
    let subtotal = 0
    const items = validatedData.items.map((item) => {
      const itemTotal = item.quantity * item.unit_cost
      subtotal += itemTotal
      return {
        ...item,
        total: itemTotal,
      }
    })

    const taxAmount = 0 // Can be calculated based on requirements
    const total = subtotal + taxAmount

    // Generate PO number
    const poNumber = `PO-${Date.now()}`

    const { data, error } = await supabase
      .from('purchase_orders')
      .insert({
        po_number: poNumber,
        supplier_id: validatedData.supplier_id,
        store_id: validatedData.store_id,
        status: 'pending',
        expected_date: validatedData.expected_date || null,
        subtotal,
        tax_amount: taxAmount,
        total,
        notes: validatedData.notes || null,
        items: items as any,
      })
      .select()
      .single()

    if (error) throw new Error(error.message)

    return res.status(201).json({ purchase_order: data, message: 'Purchase order created successfully' })
  } catch (error: any) {
    return res.status(400).json({ error: error.message })
  }
}

async function updatePurchaseOrder(req: VercelRequest, res: VercelResponse, poId: string) {
  try {
    const { status, notes } = req.body

    const { data, error } = await supabase
      .from('purchase_orders')
      .update({ status, notes })
      .eq('id', poId)
      .select()
      .single()

    if (error) throw new Error(error.message)

    return res.status(200).json({ purchase_order: data, message: 'Purchase order updated successfully' })
  } catch (error: any) {
    return res.status(400).json({ error: error.message })
  }
}

async function receivePurchaseOrder(req: VercelRequest, res: VercelResponse, poId: string, userId: string) {
  try {
    // Get the purchase order
    const { data: po, error: poError } = await supabase
      .from('purchase_orders')
      .select('*')
      .eq('id', poId)
      .single()

    if (poError || !po) {
      return res.status(404).json({ error: 'Purchase order not found' })
    }

    if (po.status === 'received') {
      return res.status(400).json({ error: 'Purchase order already received' })
    }

    const items = po.items as any[]

    // Create batches for each item
    const batchPromises = items.map((item) =>
      supabase.from('batches').insert({
        item_id: item.item_id,
        store_id: po.store_id,
        quantity: item.quantity,
        cost_price: item.unit_cost,
      })
    )

    await Promise.all(batchPromises)

    // Create stock movements
    const movementPromises = items.map((item) =>
      supabase.from('stock_movements').insert({
        item_id: item.item_id,
        store_id: po.store_id,
        quantity: item.quantity,
        movement_type: 'in',
        reference_type: 'purchase_order',
        reference_id: poId,
        user_id: userId,
      })
    )

    await Promise.all(movementPromises)

    // Update PO status
    const { data, error } = await supabase
      .from('purchase_orders')
      .update({
        status: 'received',
        received_date: new Date().toISOString(),
      })
      .eq('id', poId)
      .select()
      .single()

    if (error) throw new Error(error.message)

    return res.status(200).json({
      purchase_order: data,
      message: 'Purchase order received successfully'
    })
  } catch (error: any) {
    return res.status(400).json({ error: error.message })
  }
}
