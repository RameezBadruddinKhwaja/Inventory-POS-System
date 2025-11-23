'use client'

import { useState, useEffect, useRef } from 'react'
import { useAuth, useRequireAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'
import {
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  Search,
  Barcode,
  CreditCard,
  Wallet,
  Smartphone,
  Printer,
  Home
} from 'lucide-react'
import Link from 'next/link'
import { formatCurrency } from '@/lib/utils'
import { supabase } from '@/lib/supabase'

interface CartItem {
  item_id: string
  name: string
  sku: string
  quantity: number
  unit_price: number
  tax_rate: number
  discount: number
}

interface Item {
  id: string
  name: string
  sku: string
  barcode: string | null
  selling_price: number
  tax_rate: number
}

export default function POSPage() {
  const { user } = useRequireAuth('cashier')
  const { toast } = useToast()

  const [cart, setCart] = useState<CartItem[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<Item[]>([])
  const [customerName, setCustomerName] = useState('')
  const [customerEmail, setCustomerEmail] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'mobile' | 'other'>('cash')
  const [loading, setLoading] = useState(false)
  const [barcodeInput, setBarcodeInput] = useState('')

  const searchInputRef = useRef<HTMLInputElement>(null)
  const barcodeInputRef = useRef<HTMLInputElement>(null)

  // Calculate totals
  const subtotal = cart.reduce((sum, item) => {
    const itemTotal = item.quantity * item.unit_price
    return sum + itemTotal
  }, 0)

  const totalDiscount = cart.reduce((sum, item) => {
    const itemTotal = item.quantity * item.unit_price
    const discount = itemTotal * (item.discount / 100)
    return sum + discount
  }, 0)

  const taxAmount = cart.reduce((sum, item) => {
    const itemTotal = item.quantity * item.unit_price
    const afterDiscount = itemTotal - (itemTotal * (item.discount / 100))
    const tax = afterDiscount * (item.tax_rate / 100)
    return sum + tax
  }, 0)

  const total = subtotal - totalDiscount + taxAmount

  // Search items
  useEffect(() => {
    const searchItems = async () => {
      if (searchQuery.length < 2) {
        setSearchResults([])
        return
      }

      const { data, error } = await supabase
        .from('items')
        .select('*')
        .eq('is_active', true)
        .or(`name.ilike.%${searchQuery}%,sku.ilike.%${searchQuery}%`)
        .limit(10)

      if (!error && data) {
        setSearchResults(data)
      }
    }

    const debounce = setTimeout(searchItems, 300)
    return () => clearTimeout(debounce)
  }, [searchQuery])

  // Barcode scanning
  const handleBarcodeScann = async (barcode: string) => {
    const { data, error } = await supabase
      .from('items')
      .select('*')
      .eq('barcode', barcode)
      .eq('is_active', true)
      .single()

    if (error || !data) {
      toast({
        title: 'Item not found',
        description: `No item with barcode ${barcode}`,
        variant: 'destructive',
      })
      return
    }

    addToCart(data)
    setBarcodeInput('')
  }

  // Add to cart
  const addToCart = (item: Item) => {
    const existing = cart.find((i) => i.item_id === item.id)

    if (existing) {
      setCart(cart.map((i) =>
        i.item_id === item.id
          ? { ...i, quantity: i.quantity + 1 }
          : i
      ))
    } else {
      setCart([...cart, {
        item_id: item.id,
        name: item.name,
        sku: item.sku,
        quantity: 1,
        unit_price: item.selling_price,
        tax_rate: item.tax_rate || 0,
        discount: 0,
      }])
    }

    setSearchQuery('')
    setSearchResults([])
    toast({
      title: 'Added to cart',
      description: item.name,
    })
  }

  // Update quantity
  const updateQuantity = (itemId: string, delta: number) => {
    setCart(cart.map((item) => {
      if (item.item_id === itemId) {
        const newQuantity = Math.max(1, item.quantity + delta)
        return { ...item, quantity: newQuantity }
      }
      return item
    }))
  }

  // Remove from cart
  const removeFromCart = (itemId: string) => {
    setCart(cart.filter((item) => item.item_id !== itemId))
  }

  // Clear cart
  const clearCart = () => {
    setCart([])
    setCustomerName('')
    setCustomerEmail('')
    setCustomerPhone('')
  }

  // Complete sale
  const completeSale = async () => {
    if (cart.length === 0) {
      toast({
        title: 'Empty cart',
        description: 'Please add items to cart',
        variant: 'destructive',
      })
      return
    }

    if (!user?.store_id) {
      toast({
        title: 'No store assigned',
        description: 'Please contact administrator',
        variant: 'destructive',
      })
      return
    }

    setLoading(true)

    try {
      // Get auth token
      const { data: { session } } = await supabase.auth.getSession()

      if (!session) throw new Error('Not authenticated')

      const response = await fetch('/api/pos/sale', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          store_id: user.store_id,
          customer_name: customerName || null,
          customer_email: customerEmail || null,
          customer_phone: customerPhone || null,
          payment_method: paymentMethod,
          items: cart.map((item) => ({
            item_id: item.item_id,
            quantity: item.quantity,
            unit_price: item.unit_price,
            discount: item.discount,
          })),
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Sale failed')
      }

      toast({
        title: 'Sale completed',
        description: `Invoice: ${result.sale.invoice_number}`,
      })

      // Print receipt (placeholder)
      // printReceipt(result.sale)

      clearCart()
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      // F1 - Focus search
      if (e.key === 'F1') {
        e.preventDefault()
        searchInputRef.current?.focus()
      }

      // F2 - Focus barcode
      if (e.key === 'F2') {
        e.preventDefault()
        barcodeInputRef.current?.focus()
      }

      // F3 - Complete sale
      if (e.key === 'F3') {
        e.preventDefault()
        completeSale()
      }

      // F4 - Clear cart
      if (e.key === 'F4') {
        e.preventDefault()
        if (confirm('Clear cart?')) {
          clearCart()
        }
      }
    }

    window.addEventListener('keydown', handleKeyPress)
    return () => window.removeEventListener('keydown', handleKeyPress)
  }, [cart, user])

  if (!user) return <div>Loading...</div>

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 border-b">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost" size="icon">
                <Home className="w-5 h-5" />
              </Button>
            </Link>
            <h1 className="text-2xl font-bold">POS Register</h1>
            <div className="text-sm text-gray-600 dark:text-gray-400">
              Cashier: {user.full_name}
            </div>
          </div>
          <div className="text-sm text-gray-600 dark:text-gray-400">
            <kbd className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded">F1</kbd> Search
            <kbd className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded ml-2">F2</kbd> Barcode
            <kbd className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded ml-2">F3</kbd> Complete
            <kbd className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded ml-2">F4</kbd> Clear
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Search & Products */}
          <div className="lg:col-span-2 space-y-4">
            {/* Search */}
            <Card>
              <CardContent className="pt-6">
                <div className="space-y-4">
                  <div>
                    <Label>Search Product (F1)</Label>
                    <Input
                      ref={searchInputRef}
                      type="text"
                      placeholder="Search by name or SKU..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="text-lg"
                      icon={<Search className="w-5 h-5" />}
                    />
                  </div>

                  <div>
                    <Label>Barcode Scanner (F2)</Label>
                    <div className="flex gap-2">
                      <Input
                        ref={barcodeInputRef}
                        type="text"
                        placeholder="Scan or enter barcode..."
                        value={barcodeInput}
                        onChange={(e) => setBarcodeInput(e.target.value)}
                        onKeyPress={(e) => {
                          if (e.key === 'Enter' && barcodeInput) {
                            handleBarcodeScann(barcodeInput)
                          }
                        }}
                        className="text-lg"
                      />
                      <Button onClick={() => handleBarcodeScann(barcodeInput)}>
                        <Barcode className="w-5 h-5" />
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Search Results */}
                {searchResults.length > 0 && (
                  <div className="mt-4 border rounded-lg divide-y max-h-96 overflow-y-auto">
                    {searchResults.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => addToCart(item)}
                        className="w-full p-4 text-left hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                      >
                        <div className="flex justify-between items-center">
                          <div>
                            <div className="font-medium">{item.name}</div>
                            <div className="text-sm text-gray-600">SKU: {item.sku}</div>
                          </div>
                          <div className="text-lg font-bold">
                            {formatCurrency(item.selling_price)}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Cart Items */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ShoppingCart className="w-5 h-5" />
                  Cart ({cart.length} items)
                </CardTitle>
              </CardHeader>
              <CardContent>
                {cart.length === 0 ? (
                  <div className="text-center py-12 text-gray-500">
                    <ShoppingCart className="w-16 h-16 mx-auto mb-4 opacity-50" />
                    <p>Cart is empty</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {cart.map((item) => (
                      <div
                        key={item.item_id}
                        className="flex items-center gap-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg"
                      >
                        <div className="flex-1">
                          <div className="font-medium">{item.name}</div>
                          <div className="text-sm text-gray-600">{formatCurrency(item.unit_price)}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => updateQuantity(item.item_id, -1)}
                          >
                            <Minus className="w-4 h-4" />
                          </Button>
                          <span className="w-12 text-center font-bold">{item.quantity}</span>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => updateQuantity(item.item_id, 1)}
                          >
                            <Plus className="w-4 h-4" />
                          </Button>
                        </div>
                        <div className="w-24 text-right font-bold">
                          {formatCurrency(item.quantity * item.unit_price)}
                        </div>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => removeFromCart(item.item_id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right: Checkout */}
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Customer Info (Optional)</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Input
                  placeholder="Customer Name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                />
                <Input
                  type="email"
                  placeholder="Email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                />
                <Input
                  type="tel"
                  placeholder="Phone"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Payment Method</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-2">
                <Button
                  variant={paymentMethod === 'cash' ? 'default' : 'outline'}
                  onClick={() => setPaymentMethod('cash')}
                  className="pos-button"
                >
                  <Wallet className="w-5 h-5 mr-2" />
                  Cash
                </Button>
                <Button
                  variant={paymentMethod === 'card' ? 'default' : 'outline'}
                  onClick={() => setPaymentMethod('card')}
                  className="pos-button"
                >
                  <CreditCard className="w-5 h-5 mr-2" />
                  Card
                </Button>
                <Button
                  variant={paymentMethod === 'mobile' ? 'default' : 'outline'}
                  onClick={() => setPaymentMethod('mobile')}
                  className="pos-button"
                >
                  <Smartphone className="w-5 h-5 mr-2" />
                  Mobile
                </Button>
                <Button
                  variant={paymentMethod === 'other' ? 'default' : 'outline'}
                  onClick={() => setPaymentMethod('other')}
                  className="pos-button"
                >
                  Other
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between text-lg">
                  <span>Subtotal:</span>
                  <span>{formatCurrency(subtotal)}</span>
                </div>
                {totalDiscount > 0 && (
                  <div className="flex justify-between text-lg text-green-600">
                    <span>Discount:</span>
                    <span>-{formatCurrency(totalDiscount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-lg">
                  <span>Tax:</span>
                  <span>{formatCurrency(taxAmount)}</span>
                </div>
                <div className="border-t pt-2">
                  <div className="flex justify-between text-2xl font-bold">
                    <span>Total:</span>
                    <span>{formatCurrency(total)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="space-y-2">
              <Button
                onClick={completeSale}
                disabled={loading || cart.length === 0}
                className="w-full pos-button text-xl h-16 bg-green-600 hover:bg-green-700"
              >
                <CreditCard className="w-6 h-6 mr-2" />
                Complete Sale (F3)
              </Button>
              <Button
                onClick={clearCart}
                variant="outline"
                className="w-full"
                disabled={cart.length === 0}
              >
                Clear Cart (F4)
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
