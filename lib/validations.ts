import { z } from 'zod'

// Item validation
export const itemSchema = z.object({
  name: z.string().min(1, 'Name is required').max(255),
  sku: z.string().min(1, 'SKU is required').max(100),
  barcode: z.string().optional(),
  description: z.string().optional(),
  category: z.string().optional(),
  unit: z.string().min(1, 'Unit is required'),
  cost_price: z.number().min(0, 'Cost price must be positive'),
  selling_price: z.number().min(0, 'Selling price must be positive'),
  reorder_level: z.number().min(0).default(10),
  tax_rate: z.number().min(0).max(100).default(0),
  image_url: z.string().url().optional().or(z.literal('')),
})

export type ItemFormData = z.infer<typeof itemSchema>

// Sale validation
export const saleItemSchema = z.object({
  item_id: z.string().uuid(),
  quantity: z.number().min(1, 'Quantity must be at least 1'),
  unit_price: z.number().min(0),
  discount: z.number().min(0).max(100).default(0),
})

export const saleSchema = z.object({
  store_id: z.string().uuid(),
  customer_name: z.string().optional(),
  customer_email: z.string().email().optional().or(z.literal('')),
  customer_phone: z.string().optional(),
  payment_method: z.enum(['cash', 'card', 'mobile', 'other']),
  items: z.array(saleItemSchema).min(1, 'At least one item is required'),
  notes: z.string().optional(),
})

export type SaleFormData = z.infer<typeof saleSchema>

// Supplier validation
export const supplierSchema = z.object({
  name: z.string().min(1, 'Name is required').max(255),
  contact_person: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  country: z.string().optional(),
  payment_terms: z.string().optional(),
  notes: z.string().optional(),
})

export type SupplierFormData = z.infer<typeof supplierSchema>

// Purchase Order validation
export const purchaseOrderItemSchema = z.object({
  item_id: z.string().uuid(),
  quantity: z.number().min(1),
  unit_cost: z.number().min(0),
})

export const purchaseOrderSchema = z.object({
  supplier_id: z.string().uuid(),
  store_id: z.string().uuid(),
  expected_date: z.string().optional(),
  items: z.array(purchaseOrderItemSchema).min(1),
  notes: z.string().optional(),
})

export type PurchaseOrderFormData = z.infer<typeof purchaseOrderSchema>

// Store validation
export const storeSchema = z.object({
  name: z.string().min(1, 'Name is required').max(255),
  code: z.string().min(1, 'Code is required').max(50),
  address: z.string().optional(),
  city: z.string().optional(),
  phone: z.string().optional(),
  manager_name: z.string().optional(),
  is_active: z.boolean().default(true),
})

export type StoreFormData = z.infer<typeof storeSchema>

// Stock Transfer validation
export const stockTransferSchema = z.object({
  from_store_id: z.string().uuid(),
  to_store_id: z.string().uuid(),
  item_id: z.string().uuid(),
  quantity: z.number().min(1),
  notes: z.string().optional(),
})

export type StockTransferFormData = z.infer<typeof stockTransferSchema>

// User validation
export const userSchema = z.object({
  email: z.string().email(),
  full_name: z.string().min(1, 'Name is required'),
  role: z.enum(['admin', 'manager', 'cashier', 'viewer']),
  store_id: z.string().uuid().optional(),
  is_active: z.boolean().default(true),
})

export type UserFormData = z.infer<typeof userSchema>
