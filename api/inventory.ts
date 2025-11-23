import type { VercelRequest, VercelResponse } from '@vercel/node'
import { createClient } from '@supabase/supabase-js'
import { itemSchema } from '@/lib/validations'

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
    if (req.method === 'GET' && req.url === '/api/inventory/items') {
      return await getItems(req, res)
    }

    if (req.method === 'POST' && req.url === '/api/inventory/items') {
      return await createItem(req, res)
    }

    if (req.method === 'PUT' && req.url?.startsWith('/api/inventory/items/')) {
      const itemId = req.url.split('/').pop()
      return await updateItem(req, res, itemId!)
    }

    if (req.method === 'DELETE' && req.url?.startsWith('/api/inventory/items/')) {
      const itemId = req.url.split('/').pop()
      return await deleteItem(req, res, itemId!)
    }

    if (req.method === 'GET' && req.url === '/api/inventory/stock-levels') {
      return await getStockLevels(req, res)
    }

    if (req.method === 'POST' && req.url === '/api/inventory/adjust-stock') {
      return await adjustStock(req, res, user.id)
    }

    if (req.method === 'GET' && req.url === '/api/inventory/movements') {
      return await getStockMovements(req, res)
    }

    return res.status(404).json({ error: 'Not found' })
  } catch (error: any) {
    console.error('Inventory API Error:', error)
    return res.status(500).json({ error: error.message })
  }
}

async function getItems(req: VercelRequest, res: VercelResponse) {
  try {
    const { search, category, is_active = 'true' } = req.query

    let query = supabase
      .from('items')
      .select('*')
      .order('name', { ascending: true })

    if (search) {
      query = query.ilike('name', `%${search}%`)
    }

    if (category) {
      query = query.eq('category', category as string)
    }

    if (is_active !== 'all') {
      query = query.eq('is_active', is_active === 'true')
    }

    const { data, error } = await query

    if (error) {
      throw new Error(error.message)
    }

    return res.status(200).json({ items: data })
  } catch (error: any) {
    return res.status(500).json({ error: error.message })
  }
}

async function createItem(req: VercelRequest, res: VercelResponse) {
  try {
    const validatedData = itemSchema.parse(req.body)

    const { data, error } = await supabase
      .from('items')
      .insert([validatedData])
      .select()
      .single()

    if (error) {
      throw new Error(error.message)
    }

    return res.status(201).json({ item: data, message: 'Item created successfully' })
  } catch (error: any) {
    return res.status(400).json({ error: error.message })
  }
}

async function updateItem(req: VercelRequest, res: VercelResponse, itemId: string) {
  try {
    const validatedData = itemSchema.partial().parse(req.body)

    const { data, error } = await supabase
      .from('items')
      .update(validatedData)
      .eq('id', itemId)
      .select()
      .single()

    if (error) {
      throw new Error(error.message)
    }

    return res.status(200).json({ item: data, message: 'Item updated successfully' })
  } catch (error: any) {
    return res.status(400).json({ error: error.message })
  }
}

async function deleteItem(req: VercelRequest, res: VercelResponse, itemId: string) {
  try {
    // Soft delete by setting is_active to false
    const { data, error } = await supabase
      .from('items')
      .update({ is_active: false })
      .eq('id', itemId)
      .select()
      .single()

    if (error) {
      throw new Error(error.message)
    }

    return res.status(200).json({ item: data, message: 'Item deleted successfully' })
  } catch (error: any) {
    return res.status(400).json({ error: error.message })
  }
}

async function getStockLevels(req: VercelRequest, res: VercelResponse) {
  try {
    const { store_id } = req.query

    let query = supabase
      .from('stock_levels')
      .select('*')
      .order('item_name', { ascending: true })

    if (store_id) {
      query = query.eq('store_id', store_id as string)
    }

    const { data, error } = await query

    if (error) {
      throw new Error(error.message)
    }

    return res.status(200).json({ stock_levels: data })
  } catch (error: any) {
    return res.status(500).json({ error: error.message })
  }
}

async function adjustStock(req: VercelRequest, res: VercelResponse, userId: string) {
  try {
    const { item_id, store_id, quantity, notes, cost_price } = req.body

    if (!item_id || !store_id || quantity === undefined) {
      return res.status(400).json({ error: 'Missing required fields' })
    }

    // Create batch entry
    const { data: batch, error: batchError } = await supabase
      .from('batches')
      .insert({
        item_id,
        store_id,
        quantity,
        cost_price: cost_price || 0,
      })
      .select()
      .single()

    if (batchError) {
      throw new Error(batchError.message)
    }

    // Create stock movement
    const { error: movementError } = await supabase
      .from('stock_movements')
      .insert({
        item_id,
        store_id,
        quantity,
        movement_type: 'adjustment',
        reference_type: 'manual',
        reference_id: batch.id,
        notes,
        user_id: userId,
      })

    if (movementError) {
      throw new Error(movementError.message)
    }

    return res.status(201).json({
      batch,
      message: 'Stock adjusted successfully'
    })
  } catch (error: any) {
    return res.status(400).json({ error: error.message })
  }
}

async function getStockMovements(req: VercelRequest, res: VercelResponse) {
  try {
    const { item_id, store_id, limit = 100 } = req.query

    let query = supabase
      .from('stock_movements')
      .select('*, items(name, sku), stores(name)')
      .order('created_at', { ascending: false })
      .limit(Number(limit))

    if (item_id) {
      query = query.eq('item_id', item_id as string)
    }

    if (store_id) {
      query = query.eq('store_id', store_id as string)
    }

    const { data, error } = await query

    if (error) {
      throw new Error(error.message)
    }

    return res.status(200).json({ movements: data })
  } catch (error: any) {
    return res.status(500).json({ error: error.message })
  }
}
