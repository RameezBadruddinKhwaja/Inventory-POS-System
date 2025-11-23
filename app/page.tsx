import Link from 'next/link'
import { Button } from '@/components/ui/button'
import {
  ShoppingCart,
  Package,
  TruckIcon,
  BarChart3,
  Store,
  Settings
} from 'lucide-react'

export default function Home() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-16">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-gray-900 dark:text-white mb-4">
            Inventory & POS System
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300">
            Production-ready system with offline support and AI-powered insights
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
          {/* POS Register */}
          <Link href="/pos">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-8 hover:shadow-xl transition-all hover:scale-105 cursor-pointer">
              <div className="flex items-center justify-center w-16 h-16 bg-blue-500 rounded-lg mb-4">
                <ShoppingCart className="w-8 h-8 text-white" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                POS Register
              </h2>
              <p className="text-gray-600 dark:text-gray-400">
                Process sales with barcode scanning and keyboard shortcuts
              </p>
            </div>
          </Link>

          {/* Inventory */}
          <Link href="/inventory">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-8 hover:shadow-xl transition-all hover:scale-105 cursor-pointer">
              <div className="flex items-center justify-center w-16 h-16 bg-green-500 rounded-lg mb-4">
                <Package className="w-8 h-8 text-white" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                Inventory
              </h2>
              <p className="text-gray-600 dark:text-gray-400">
                Manage items, stock levels, and movements
              </p>
            </div>
          </Link>

          {/* Suppliers */}
          <Link href="/suppliers">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-8 hover:shadow-xl transition-all hover:scale-105 cursor-pointer">
              <div className="flex items-center justify-center w-16 h-16 bg-purple-500 rounded-lg mb-4">
                <TruckIcon className="w-8 h-8 text-white" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                Suppliers
              </h2>
              <p className="text-gray-600 dark:text-gray-400">
                Manage suppliers and purchase orders
              </p>
            </div>
          </Link>

          {/* Reports */}
          <Link href="/reports">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-8 hover:shadow-xl transition-all hover:scale-105 cursor-pointer">
              <div className="flex items-center justify-center w-16 h-16 bg-orange-500 rounded-lg mb-4">
                <BarChart3 className="w-8 h-8 text-white" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                Reports
              </h2>
              <p className="text-gray-600 dark:text-gray-400">
                Sales reports, analytics, and stock alerts
              </p>
            </div>
          </Link>

          {/* Stores */}
          <Link href="/stores">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-8 hover:shadow-xl transition-all hover:scale-105 cursor-pointer">
              <div className="flex items-center justify-center w-16 h-16 bg-teal-500 rounded-lg mb-4">
                <Store className="w-8 h-8 text-white" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                Stores
              </h2>
              <p className="text-gray-600 dark:text-gray-400">
                Multi-store management and stock transfers
              </p>
            </div>
          </Link>

          {/* Settings */}
          <Link href="/settings">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-8 hover:shadow-xl transition-all hover:scale-105 cursor-pointer">
              <div className="flex items-center justify-center w-16 h-16 bg-gray-500 rounded-lg mb-4">
                <Settings className="w-8 h-8 text-white" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                Settings
              </h2>
              <p className="text-gray-600 dark:text-gray-400">
                Configure system preferences and users
              </p>
            </div>
          </Link>
        </div>

        <div className="text-center mt-12">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded-full">
            <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
            <span className="text-sm font-medium">System Online - Offline Mode Available</span>
          </div>
        </div>
      </div>
    </main>
  )
}
