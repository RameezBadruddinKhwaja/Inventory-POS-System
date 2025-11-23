import Dexie, { Table } from 'dexie'

export interface OfflineSale {
  id?: string
  timestamp: number
  store_id: string
  user_id: string
  customer_name?: string
  customer_email?: string
  customer_phone?: string
  items: any[]
  subtotal: number
  tax_amount: number
  total: number
  payment_method: string
  synced: boolean
}

export interface OfflineStockMovement {
  id?: string
  timestamp: number
  item_id: string
  store_id: string
  quantity: number
  movement_type: string
  synced: boolean
}

export class OfflineDatabase extends Dexie {
  sales!: Table<OfflineSale>
  stockMovements!: Table<OfflineStockMovement>

  constructor() {
    super('POSOfflineDB')

    this.version(1).stores({
      sales: '++id, timestamp, synced',
      stockMovements: '++id, timestamp, synced',
    })
  }
}

export const offlineDb = new OfflineDatabase()

// Sync functions
export async function saveSaleOffline(sale: OfflineSale) {
  await offlineDb.sales.add(sale)
}

export async function getUnsyncedSales() {
  return await offlineDb.sales.where('synced').equals(false).toArray()
}

export async function markSaleAsSynced(id: string) {
  await offlineDb.sales.update(id, { synced: true })
}

export async function syncOfflineData() {
  const unsyncedSales = await getUnsyncedSales()

  for (const sale of unsyncedSales) {
    try {
      // Sync with server
      const response = await fetch('/api/pos/sale', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(sale),
      })

      if (response.ok && sale.id) {
        await markSaleAsSynced(sale.id)
      }
    } catch (error) {
      console.error('Sync failed for sale:', sale.id, error)
    }
  }
}

// Check online status and sync
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    console.log('Back online, syncing data...')
    syncOfflineData()
  })
}
