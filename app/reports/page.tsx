'use client'

import { useState, useEffect } from 'react'
import { useRequireAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useToast } from '@/hooks/use-toast'
import { BarChart3, TrendingUp, DollarSign, Package, Home, Download } from 'lucide-react'
import Link from 'next/link'
import { formatCurrency } from '@/lib/utils'
import { supabase } from '@/lib/supabase'

interface SalesSummary {
  total_revenue: number
  total_cost: number
  total_profit: number
  profit_margin: number
  transaction_count: number
}

interface TopSellingItem {
  item_id: string
  item_name: string
  sku: string
  total_quantity: number
  total_revenue: number
}

interface LowStockItem {
  item_id: string
  item_name: string
  sku: string
  current_stock: number
  reorder_level: number
}

export default function ReportsPage() {
  const { user } = useRequireAuth('cashier')
  const { toast } = useToast()

  const [salesSummary, setSalesSummary] = useState<SalesSummary | null>(null)
  const [topItems, setTopItems] = useState<TopSellingItem[]>([])
  const [lowStockItems, setLowStockItems] = useState<LowStockItem[]>([])
  const [loading, setLoading] = useState(true)
  const [dateRange, setDateRange] = useState({
    start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0],
  })

  useEffect(() => {
    loadReports()
  }, [dateRange])

  const loadReports = async () => {
    setLoading(true)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) throw new Error('Not authenticated')

      // Load profit analysis
      const profitResponse = await fetch(
        `/api/reports/profit-analysis?start_date=${dateRange.start}&end_date=${dateRange.end}${user?.store_id ? `&store_id=${user.store_id}` : ''}`,
        {
          headers: {
            'Authorization': `Bearer ${session.access_token}`,
          },
        }
      )

      if (profitResponse.ok) {
        const profitData = await profitResponse.json()
        setSalesSummary(profitData.profit_analysis)
      }

      // Load top selling items
      const topItemsResponse = await fetch(
        `/api/reports/top-selling?start_date=${dateRange.start}&end_date=${dateRange.end}&limit=10${user?.store_id ? `&store_id=${user.store_id}` : ''}`,
        {
          headers: {
            'Authorization': `Bearer ${session.access_token}`,
          },
        }
      )

      if (topItemsResponse.ok) {
        const topItemsData = await topItemsResponse.json()
        setTopItems(topItemsData.top_items)
      }

      // Load low stock items
      const lowStockResponse = await fetch(
        `/api/reports/low-stock${user?.store_id ? `?store_id=${user.store_id}` : ''}`,
        {
          headers: {
            'Authorization': `Bearer ${session.access_token}`,
          },
        }
      )

      if (lowStockResponse.ok) {
        const lowStockData = await lowStockResponse.json()
        setLowStockItems(lowStockData.low_stock_items)
      }
    } catch (error: any) {
      toast({
        title: 'Error loading reports',
        description: error.message,
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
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
                <BarChart3 className="w-6 h-6" />
                Reports & Analytics
              </h1>
            </div>
            <Button variant="outline">
              <Download className="w-4 h-4 mr-2" />
              Export
            </Button>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6">
        {/* Date range selector */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="flex gap-4 items-end">
              <div>
                <label className="text-sm font-medium mb-2 block">From</label>
                <input
                  type="date"
                  className="px-3 py-2 border rounded-md"
                  value={dateRange.start}
                  onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">To</label>
                <input
                  type="date"
                  className="px-3 py-2 border rounded-md"
                  value={dateRange.end}
                  onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
                />
              </div>
              <Button onClick={loadReports}>Refresh</Button>
            </div>
          </CardContent>
        </Card>

        {loading ? (
          <div className="text-center py-12">Loading reports...</div>
        ) : (
          <>
            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Total Revenue</p>
                      <p className="text-2xl font-bold">
                        {formatCurrency(salesSummary?.total_revenue || 0)}
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-green-100 dark:bg-green-900 rounded-lg flex items-center justify-center">
                      <DollarSign className="w-6 h-6 text-green-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Total Profit</p>
                      <p className="text-2xl font-bold">
                        {formatCurrency(salesSummary?.total_profit || 0)}
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center">
                      <TrendingUp className="w-6 h-6 text-blue-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Profit Margin</p>
                      <p className="text-2xl font-bold">
                        {salesSummary?.profit_margin.toFixed(2)}%
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900 rounded-lg flex items-center justify-center">
                      <BarChart3 className="w-6 h-6 text-purple-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Transactions</p>
                      <p className="text-2xl font-bold">
                        {salesSummary?.transaction_count || 0}
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-orange-100 dark:bg-orange-900 rounded-lg flex items-center justify-center">
                      <Package className="w-6 h-6 text-orange-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Top Selling Items */}
              <Card>
                <CardHeader>
                  <CardTitle>Top Selling Items</CardTitle>
                </CardHeader>
                <CardContent>
                  {topItems.length === 0 ? (
                    <p className="text-center text-gray-500 py-8">No sales data</p>
                  ) : (
                    <div className="space-y-3">
                      {topItems.map((item, index) => (
                        <div key={item.item_id} className="flex items-center gap-4 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                          <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white font-bold">
                            {index + 1}
                          </div>
                          <div className="flex-1">
                            <div className="font-medium">{item.item_name}</div>
                            <div className="text-sm text-gray-600">{item.sku}</div>
                          </div>
                          <div className="text-right">
                            <div className="font-bold">{item.total_quantity} units</div>
                            <div className="text-sm text-gray-600">
                              {formatCurrency(item.total_revenue)}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Low Stock Items */}
              <Card className="border-orange-500">
                <CardHeader>
                  <CardTitle className="text-orange-600">Low Stock Alerts</CardTitle>
                </CardHeader>
                <CardContent>
                  {lowStockItems.length === 0 ? (
                    <p className="text-center text-gray-500 py-8">All items well stocked</p>
                  ) : (
                    <div className="space-y-3">
                      {lowStockItems.slice(0, 10).map((item) => (
                        <div key={item.item_id} className="flex justify-between items-center p-3 bg-orange-50 dark:bg-orange-900/20 rounded-lg">
                          <div>
                            <div className="font-medium">{item.item_name}</div>
                            <div className="text-sm text-gray-600">{item.sku}</div>
                          </div>
                          <div className="text-right">
                            <div className="font-bold text-orange-600">
                              {item.current_stock} units
                            </div>
                            <div className="text-sm text-gray-600">
                              Reorder: {item.reorder_level}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
