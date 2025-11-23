export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      items: {
        Row: {
          id: string
          created_at: string
          updated_at: string
          name: string
          sku: string
          barcode: string | null
          description: string | null
          category: string | null
          unit: string
          cost_price: number
          selling_price: number
          reorder_level: number
          tax_rate: number
          image_url: string | null
          is_active: boolean
        }
        Insert: {
          id?: string
          created_at?: string
          updated_at?: string
          name: string
          sku: string
          barcode?: string | null
          description?: string | null
          category?: string | null
          unit: string
          cost_price: number
          selling_price: number
          reorder_level?: number
          tax_rate?: number
          image_url?: string | null
          is_active?: boolean
        }
        Update: {
          id?: string
          created_at?: string
          updated_at?: string
          name?: string
          sku?: string
          barcode?: string | null
          description?: string | null
          category?: string | null
          unit?: string
          cost_price?: number
          selling_price?: number
          reorder_level?: number
          tax_rate?: number
          image_url?: string | null
          is_active?: boolean
        }
      }
      batches: {
        Row: {
          id: string
          created_at: string
          item_id: string
          store_id: string
          quantity: number
          cost_price: number
          batch_number: string | null
          expiry_date: string | null
          received_date: string
        }
        Insert: {
          id?: string
          created_at?: string
          item_id: string
          store_id: string
          quantity: number
          cost_price: number
          batch_number?: string | null
          expiry_date?: string | null
          received_date?: string
        }
        Update: {
          id?: string
          created_at?: string
          item_id?: string
          store_id?: string
          quantity?: number
          cost_price?: number
          batch_number?: string | null
          expiry_date?: string | null
          received_date?: string
        }
      }
      stock_movements: {
        Row: {
          id: string
          created_at: string
          item_id: string
          store_id: string
          quantity: number
          movement_type: 'in' | 'out' | 'transfer' | 'adjustment'
          reference_type: string | null
          reference_id: string | null
          notes: string | null
          user_id: string | null
        }
        Insert: {
          id?: string
          created_at?: string
          item_id: string
          store_id: string
          quantity: number
          movement_type: 'in' | 'out' | 'transfer' | 'adjustment'
          reference_type?: string | null
          reference_id?: string | null
          notes?: string | null
          user_id?: string | null
        }
        Update: {
          id?: string
          created_at?: string
          item_id?: string
          store_id?: string
          quantity?: number
          movement_type?: 'in' | 'out' | 'transfer' | 'adjustment'
          reference_type?: string | null
          reference_id?: string | null
          notes?: string | null
          user_id?: string | null
        }
      }
      sales: {
        Row: {
          id: string
          created_at: string
          invoice_number: string
          store_id: string
          user_id: string
          customer_name: string | null
          customer_email: string | null
          customer_phone: string | null
          subtotal: number
          tax_amount: number
          discount_amount: number
          total: number
          payment_method: string
          payment_status: 'pending' | 'completed' | 'refunded'
          notes: string | null
          items: Json
        }
        Insert: {
          id?: string
          created_at?: string
          invoice_number: string
          store_id: string
          user_id: string
          customer_name?: string | null
          customer_email?: string | null
          customer_phone?: string | null
          subtotal: number
          tax_amount: number
          discount_amount: number
          total: number
          payment_method: string
          payment_status?: 'pending' | 'completed' | 'refunded'
          notes?: string | null
          items: Json
        }
        Update: {
          id?: string
          created_at?: string
          invoice_number?: string
          store_id?: string
          user_id?: string
          customer_name?: string | null
          customer_email?: string | null
          customer_phone?: string | null
          subtotal?: number
          tax_amount?: number
          discount_amount?: number
          total?: number
          payment_method?: string
          payment_status?: 'pending' | 'completed' | 'refunded'
          notes?: string | null
          items?: Json
        }
      }
      suppliers: {
        Row: {
          id: string
          created_at: string
          updated_at: string
          name: string
          contact_person: string | null
          email: string | null
          phone: string | null
          address: string | null
          city: string | null
          country: string | null
          payment_terms: string | null
          notes: string | null
          is_active: boolean
        }
        Insert: {
          id?: string
          created_at?: string
          updated_at?: string
          name: string
          contact_person?: string | null
          email?: string | null
          phone?: string | null
          address?: string | null
          city?: string | null
          country?: string | null
          payment_terms?: string | null
          notes?: string | null
          is_active?: boolean
        }
        Update: {
          id?: string
          created_at?: string
          updated_at?: string
          name?: string
          contact_person?: string | null
          email?: string | null
          phone?: string | null
          address?: string | null
          city?: string | null
          country?: string | null
          payment_terms?: string | null
          notes?: string | null
          is_active?: boolean
        }
      }
      purchase_orders: {
        Row: {
          id: string
          created_at: string
          updated_at: string
          po_number: string
          supplier_id: string
          store_id: string
          status: 'draft' | 'pending' | 'received' | 'cancelled'
          order_date: string
          expected_date: string | null
          received_date: string | null
          subtotal: number
          tax_amount: number
          total: number
          notes: string | null
          items: Json
        }
        Insert: {
          id?: string
          created_at?: string
          updated_at?: string
          po_number: string
          supplier_id: string
          store_id: string
          status?: 'draft' | 'pending' | 'received' | 'cancelled'
          order_date?: string
          expected_date?: string | null
          received_date?: string | null
          subtotal: number
          tax_amount: number
          total: number
          notes?: string | null
          items: Json
        }
        Update: {
          id?: string
          created_at?: string
          updated_at?: string
          po_number?: string
          supplier_id?: string
          store_id?: string
          status?: 'draft' | 'pending' | 'received' | 'cancelled'
          order_date?: string
          expected_date?: string | null
          received_date?: string | null
          subtotal?: number
          tax_amount?: number
          total?: number
          notes?: string | null
          items?: Json
        }
      }
      stores: {
        Row: {
          id: string
          created_at: string
          updated_at: string
          name: string
          code: string
          address: string | null
          city: string | null
          phone: string | null
          manager_name: string | null
          is_active: boolean
        }
        Insert: {
          id?: string
          created_at?: string
          updated_at?: string
          name: string
          code: string
          address?: string | null
          city?: string | null
          phone?: string | null
          manager_name?: string | null
          is_active?: boolean
        }
        Update: {
          id?: string
          created_at?: string
          updated_at?: string
          name?: string
          code?: string
          address?: string | null
          city?: string | null
          phone?: string | null
          manager_name?: string | null
          is_active?: boolean
        }
      }
      users: {
        Row: {
          id: string
          created_at: string
          updated_at: string
          email: string
          full_name: string
          role: 'admin' | 'manager' | 'cashier' | 'viewer'
          store_id: string | null
          is_active: boolean
        }
        Insert: {
          id: string
          created_at?: string
          updated_at?: string
          email: string
          full_name: string
          role: 'admin' | 'manager' | 'cashier' | 'viewer'
          store_id?: string | null
          is_active?: boolean
        }
        Update: {
          id?: string
          created_at?: string
          updated_at?: string
          email?: string
          full_name?: string
          role?: 'admin' | 'manager' | 'cashier' | 'viewer'
          store_id?: string | null
          is_active?: boolean
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
  }
}
