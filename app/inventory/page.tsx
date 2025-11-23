'use client'

import { useState, useEffect } from 'react'
import { useRequireAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'
import { Package, Plus, Search, Edit, Trash2, Home, AlertCircle } from 'lucide-react'
import Link from 'next/link'
import { formatCurrency } from '@/lib/utils'
import { supabase } from '@/lib/supabase'

interface Item {
  id: string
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
  is_active: boolean
}

interface StockLevel {
  item_id: string
  item_name: string
  sku: string
  current_stock: number
  reorder_level: number
  needs_reorder: boolean
}

export default function InventoryPage() {
  const { user } = useRequireAuth('manager')
  const { toast } = useToast()

  const [items, setItems] = useState<Item[]>([])
  const [stockLevels, setStockLevels] = useState<StockLevel[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<Item | null>(null)

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    barcode: '',
    description: '',
    category: '',
    unit: 'pcs',
    cost_price: 0,
    selling_price: 0,
    reorder_level: 10,
    tax_rate: 0,
  })

  useEffect(() => {
    loadItems()
    loadStockLevels()
  }, [])

  const loadItems = async () => {
    try {
      const { data, error } = await supabase
        .from('items')
        .select('*')
        .eq('is_active', true)
        .order('name')

      if (error) throw error
      setItems(data || [])
    } catch (error: any) {
      toast({
        title: 'Error loading items',
        description: error.message,
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  const loadStockLevels = async () => {
    try {
      const { data, error } = await supabase
        .from('stock_levels')
        .select('*')
        .order('item_name')

      if (error) throw error

      // Aggregate stock levels across stores
      const aggregated = new Map<string, StockLevel>()

      data?.forEach((level: any) => {
        const existing = aggregated.get(level.item_id)
        if (existing) {
          existing.current_stock += level.current_stock
        } else {
          aggregated.set(level.item_id, {
            item_id: level.item_id,
            item_name: level.item_name,
            sku: level.sku,
            current_stock: level.current_stock,
            reorder_level: level.reorder_level,
            needs_reorder: false,
          })
        }
      })

      // Update needs_reorder flag
      aggregated.forEach((level) => {
        level.needs_reorder = level.current_stock <= level.reorder_level
      })

      setStockLevels(Array.from(aggregated.values()))
    } catch (error: any) {
      console.error('Error loading stock levels:', error)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      if (editingItem) {
        // Update existing item
        const { error } = await supabase
          .from('items')
          .update(formData)
          .eq('id', editingItem.id)

        if (error) throw error

        toast({
          title: 'Item updated',
          description: 'Item has been updated successfully',
        })
      } else {
        // Create new item
        const { error } = await supabase
          .from('items')
          .insert([formData])

        if (error) throw error

        toast({
          title: 'Item created',
          description: 'New item has been added',
        })
      }

      setIsAddDialogOpen(false)
      setEditingItem(null)
      resetForm()
      loadItems()
      loadStockLevels()
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      })
    }
  }

  const handleEdit = (item: Item) => {
    setEditingItem(item)
    setFormData({
      name: item.name,
      sku: item.sku,
      barcode: item.barcode || '',
      description: item.description || '',
      category: item.category || '',
      unit: item.unit,
      cost_price: item.cost_price,
      selling_price: item.selling_price,
      reorder_level: item.reorder_level,
      tax_rate: item.tax_rate,
    })
    setIsAddDialogOpen(true)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this item?')) return

    try {
      const { error } = await supabase
        .from('items')
        .update({ is_active: false })
        .eq('id', id)

      if (error) throw error

      toast({
        title: 'Item deleted',
        description: 'Item has been deleted',
      })

      loadItems()
      loadStockLevels()
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      })
    }
  }

  const resetForm = () => {
    setFormData({
      name: '',
      sku: '',
      barcode: '',
      description: '',
      category: '',
      unit: 'pcs',
      cost_price: 0,
      selling_price: 0,
      reorder_level: 10,
      tax_rate: 0,
    })
  }

  const filteredItems = items.filter((item) =>
    item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.category?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const getStockForItem = (itemId: string) => {
    return stockLevels.find((s) => s.item_id === itemId)
  }

  if (!user) return null

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link href="/">
                <Button variant="ghost" size="icon">
                  <Home className="w-5 h-5" />
                </Button>
              </Link>
              <h1 className="text-2xl font-bold flex items-center gap-2">
                <Package className="w-6 h-6" />
                Inventory Management
              </h1>
            </div>
            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={() => { resetForm(); setEditingItem(null) }}>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Item
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>
                    {editingItem ? 'Edit Item' : 'Add New Item'}
                  </DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Name *</Label>
                      <Input
                        required
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label>SKU *</Label>
                      <Input
                        required
                        value={formData.sku}
                        onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label>Barcode</Label>
                      <Input
                        value={formData.barcode}
                        onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label>Category</Label>
                      <Input
                        value={formData.category}
                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                        placeholder="e.g., Electronics, Food"
                      />
                    </div>
                    <div>
                      <Label>Unit *</Label>
                      <Input
                        required
                        value={formData.unit}
                        onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                        placeholder="e.g., pcs, kg, ltr"
                      />
                    </div>
                    <div>
                      <Label>Reorder Level</Label>
                      <Input
                        type="number"
                        value={formData.reorder_level}
                        onChange={(e) => setFormData({ ...formData, reorder_level: Number(e.target.value) })}
                      />
                    </div>
                    <div>
                      <Label>Cost Price *</Label>
                      <Input
                        type="number"
                        step="0.01"
                        required
                        value={formData.cost_price}
                        onChange={(e) => setFormData({ ...formData, cost_price: Number(e.target.value) })}
                      />
                    </div>
                    <div>
                      <Label>Selling Price *</Label>
                      <Input
                        type="number"
                        step="0.01"
                        required
                        value={formData.selling_price}
                        onChange={(e) => setFormData({ ...formData, selling_price: Number(e.target.value) })}
                      />
                    </div>
                    <div>
                      <Label>Tax Rate (%)</Label>
                      <Input
                        type="number"
                        step="0.01"
                        value={formData.tax_rate}
                        onChange={(e) => setFormData({ ...formData, tax_rate: Number(e.target.value) })}
                      />
                    </div>
                  </div>
                  <div>
                    <Label>Description</Label>
                    <textarea
                      className="w-full min-h-[100px] rounded-md border border-input bg-background px-3 py-2 text-sm"
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button type="submit">
                      {editingItem ? 'Update' : 'Create'} Item
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6">
        {/* Search and filters */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="flex gap-4">
              <div className="flex-1">
                <Input
                  type="text"
                  placeholder="Search by name, SKU, or category..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full"
                  icon={<Search className="w-5 h-5" />}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Items table */}
        <Card>
          <CardHeader>
            <CardTitle>Items ({filteredItems.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8">Loading...</div>
            ) : filteredItems.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No items found
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Cost Price</TableHead>
                    <TableHead>Selling Price</TableHead>
                    <TableHead>Stock</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredItems.map((item) => {
                    const stock = getStockForItem(item.id)
                    return (
                      <TableRow key={item.id}>
                        <TableCell className="font-medium">
                          <div>{item.name}</div>
                          {item.barcode && (
                            <div className="text-xs text-gray-500">
                              Barcode: {item.barcode}
                            </div>
                          )}
                        </TableCell>
                        <TableCell>{item.sku}</TableCell>
                        <TableCell>{item.category || '-'}</TableCell>
                        <TableCell>{formatCurrency(item.cost_price)}</TableCell>
                        <TableCell className="font-bold">
                          {formatCurrency(item.selling_price)}
                        </TableCell>
                        <TableCell>
                          {stock ? (
                            <div className="flex items-center gap-2">
                              <span>{stock.current_stock} {item.unit}</span>
                              {stock.needs_reorder && (
                                <AlertCircle className="w-4 h-4 text-orange-500" />
                              )}
                            </div>
                          ) : (
                            <span className="text-gray-400">No stock</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleEdit(item)}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handleDelete(item.id)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Low stock alert */}
        {stockLevels.filter((s) => s.needs_reorder).length > 0 && (
          <Card className="mt-6 border-orange-500">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-orange-600">
                <AlertCircle className="w-5 h-5" />
                Low Stock Alert ({stockLevels.filter((s) => s.needs_reorder).length} items)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {stockLevels
                  .filter((s) => s.needs_reorder)
                  .slice(0, 5)
                  .map((stock) => (
                    <div key={stock.item_id} className="flex justify-between items-center p-3 bg-orange-50 dark:bg-orange-900/20 rounded">
                      <div>
                        <div className="font-medium">{stock.item_name}</div>
                        <div className="text-sm text-gray-600">SKU: {stock.sku}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-orange-600">
                          {stock.current_stock} units
                        </div>
                        <div className="text-sm text-gray-600">
                          Reorder at: {stock.reorder_level}
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
