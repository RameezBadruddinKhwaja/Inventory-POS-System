-- Inventory + POS System Database Schema
-- This schema is designed for Supabase (PostgreSQL)

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- STORES TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS stores (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    name VARCHAR(255) NOT NULL,
    code VARCHAR(50) NOT NULL UNIQUE,
    address TEXT,
    city VARCHAR(100),
    phone VARCHAR(50),
    manager_name VARCHAR(255),
    is_active BOOLEAN DEFAULT TRUE
);

CREATE INDEX idx_stores_code ON stores(code);
CREATE INDEX idx_stores_is_active ON stores(is_active);

-- ============================================================================
-- USERS TABLE (extends Supabase auth.users)
-- ============================================================================
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    email VARCHAR(255) NOT NULL UNIQUE,
    full_name VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL CHECK (role IN ('admin', 'manager', 'cashier', 'viewer')),
    store_id UUID REFERENCES stores(id) ON DELETE SET NULL,
    is_active BOOLEAN DEFAULT TRUE
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_store_id ON users(store_id);

-- ============================================================================
-- ITEMS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    name VARCHAR(255) NOT NULL,
    sku VARCHAR(100) NOT NULL UNIQUE,
    barcode VARCHAR(100) UNIQUE,
    description TEXT,
    category VARCHAR(100),
    unit VARCHAR(50) NOT NULL,
    cost_price DECIMAL(10, 2) NOT NULL DEFAULT 0,
    selling_price DECIMAL(10, 2) NOT NULL DEFAULT 0,
    reorder_level INTEGER DEFAULT 10,
    tax_rate DECIMAL(5, 2) DEFAULT 0,
    image_url TEXT,
    is_active BOOLEAN DEFAULT TRUE
);

CREATE INDEX idx_items_sku ON items(sku);
CREATE INDEX idx_items_barcode ON items(barcode) WHERE barcode IS NOT NULL;
CREATE INDEX idx_items_category ON items(category);
CREATE INDEX idx_items_is_active ON items(is_active);
CREATE INDEX idx_items_name ON items USING gin(to_tsvector('english', name));

-- ============================================================================
-- BATCHES TABLE (for inventory tracking)
-- ============================================================================
CREATE TABLE IF NOT EXISTS batches (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    item_id UUID NOT NULL REFERENCES items(id) ON DELETE CASCADE,
    store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL DEFAULT 0,
    cost_price DECIMAL(10, 2) NOT NULL,
    batch_number VARCHAR(100),
    expiry_date DATE,
    received_date TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_batches_item_id ON batches(item_id);
CREATE INDEX idx_batches_store_id ON batches(store_id);
CREATE INDEX idx_batches_expiry_date ON batches(expiry_date);

-- ============================================================================
-- STOCK MOVEMENTS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS stock_movements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    item_id UUID NOT NULL REFERENCES items(id) ON DELETE CASCADE,
    store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL,
    movement_type VARCHAR(20) NOT NULL CHECK (movement_type IN ('in', 'out', 'transfer', 'adjustment')),
    reference_type VARCHAR(50),
    reference_id UUID,
    notes TEXT,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX idx_stock_movements_item_id ON stock_movements(item_id);
CREATE INDEX idx_stock_movements_store_id ON stock_movements(store_id);
CREATE INDEX idx_stock_movements_type ON stock_movements(movement_type);
CREATE INDEX idx_stock_movements_created_at ON stock_movements(created_at);
CREATE INDEX idx_stock_movements_reference ON stock_movements(reference_type, reference_id);

-- ============================================================================
-- SUPPLIERS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS suppliers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    name VARCHAR(255) NOT NULL,
    contact_person VARCHAR(255),
    email VARCHAR(255),
    phone VARCHAR(50),
    address TEXT,
    city VARCHAR(100),
    country VARCHAR(100),
    payment_terms TEXT,
    notes TEXT,
    is_active BOOLEAN DEFAULT TRUE
);

CREATE INDEX idx_suppliers_name ON suppliers(name);
CREATE INDEX idx_suppliers_is_active ON suppliers(is_active);

-- ============================================================================
-- PURCHASE ORDERS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS purchase_orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    po_number VARCHAR(50) NOT NULL UNIQUE,
    supplier_id UUID NOT NULL REFERENCES suppliers(id) ON DELETE RESTRICT,
    store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'pending', 'received', 'cancelled')),
    order_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expected_date TIMESTAMP WITH TIME ZONE,
    received_date TIMESTAMP WITH TIME ZONE,
    subtotal DECIMAL(12, 2) NOT NULL DEFAULT 0,
    tax_amount DECIMAL(12, 2) NOT NULL DEFAULT 0,
    total DECIMAL(12, 2) NOT NULL DEFAULT 0,
    notes TEXT,
    items JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE INDEX idx_po_number ON purchase_orders(po_number);
CREATE INDEX idx_po_supplier_id ON purchase_orders(supplier_id);
CREATE INDEX idx_po_store_id ON purchase_orders(store_id);
CREATE INDEX idx_po_status ON purchase_orders(status);
CREATE INDEX idx_po_order_date ON purchase_orders(order_date);

-- ============================================================================
-- SALES TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS sales (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    invoice_number VARCHAR(50) NOT NULL UNIQUE,
    store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE SET NULL,
    customer_name VARCHAR(255),
    customer_email VARCHAR(255),
    customer_phone VARCHAR(50),
    subtotal DECIMAL(12, 2) NOT NULL DEFAULT 0,
    tax_amount DECIMAL(12, 2) NOT NULL DEFAULT 0,
    discount_amount DECIMAL(12, 2) NOT NULL DEFAULT 0,
    total DECIMAL(12, 2) NOT NULL DEFAULT 0,
    payment_method VARCHAR(50) NOT NULL,
    payment_status VARCHAR(20) NOT NULL DEFAULT 'completed' CHECK (payment_status IN ('pending', 'completed', 'refunded')),
    notes TEXT,
    items JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE INDEX idx_sales_invoice_number ON sales(invoice_number);
CREATE INDEX idx_sales_store_id ON sales(store_id);
CREATE INDEX idx_sales_user_id ON sales(user_id);
CREATE INDEX idx_sales_created_at ON sales(created_at);
CREATE INDEX idx_sales_payment_status ON sales(payment_status);
CREATE INDEX idx_sales_customer_email ON sales(customer_email) WHERE customer_email IS NOT NULL;

-- ============================================================================
-- STOCK TRANSFERS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS stock_transfers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    from_store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
    to_store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
    item_id UUID NOT NULL REFERENCES items(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_transit', 'completed', 'cancelled')),
    initiated_by UUID REFERENCES users(id) ON DELETE SET NULL,
    completed_at TIMESTAMP WITH TIME ZONE,
    notes TEXT
);

CREATE INDEX idx_stock_transfers_from_store ON stock_transfers(from_store_id);
CREATE INDEX idx_stock_transfers_to_store ON stock_transfers(to_store_id);
CREATE INDEX idx_stock_transfers_item ON stock_transfers(item_id);
CREATE INDEX idx_stock_transfers_status ON stock_transfers(status);

-- ============================================================================
-- SYNC QUEUE TABLE (for offline sync)
-- ============================================================================
CREATE TABLE IF NOT EXISTS sync_queue (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    table_name VARCHAR(100) NOT NULL,
    operation VARCHAR(20) NOT NULL CHECK (operation IN ('insert', 'update', 'delete')),
    record_id UUID NOT NULL,
    data JSONB NOT NULL,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    synced BOOLEAN DEFAULT FALSE,
    synced_at TIMESTAMP WITH TIME ZONE,
    error TEXT
);

CREATE INDEX idx_sync_queue_synced ON sync_queue(synced);
CREATE INDEX idx_sync_queue_table_name ON sync_queue(table_name);
CREATE INDEX idx_sync_queue_created_at ON sync_queue(created_at);

-- ============================================================================
-- VIEWS
-- ============================================================================

-- View: Current stock levels per store
CREATE OR REPLACE VIEW stock_levels AS
SELECT
    i.id AS item_id,
    i.name AS item_name,
    i.sku,
    s.id AS store_id,
    s.name AS store_name,
    COALESCE(SUM(b.quantity), 0) AS current_stock,
    i.reorder_level,
    CASE
        WHEN COALESCE(SUM(b.quantity), 0) <= i.reorder_level THEN TRUE
        ELSE FALSE
    END AS needs_reorder
FROM items i
CROSS JOIN stores s
LEFT JOIN batches b ON b.item_id = i.id AND b.store_id = s.id
WHERE i.is_active = TRUE AND s.is_active = TRUE
GROUP BY i.id, i.name, i.sku, s.id, s.name, i.reorder_level;

-- View: Sales summary per day
CREATE OR REPLACE VIEW daily_sales_summary AS
SELECT
    DATE(created_at) AS sale_date,
    store_id,
    COUNT(*) AS transaction_count,
    SUM(subtotal) AS total_subtotal,
    SUM(tax_amount) AS total_tax,
    SUM(discount_amount) AS total_discount,
    SUM(total) AS total_revenue
FROM sales
WHERE payment_status = 'completed'
GROUP BY DATE(created_at), store_id;

-- ============================================================================
-- FUNCTIONS
-- ============================================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Function to get current stock for an item in a store
CREATE OR REPLACE FUNCTION get_current_stock(p_item_id UUID, p_store_id UUID)
RETURNS INTEGER AS $$
DECLARE
    v_stock INTEGER;
BEGIN
    SELECT COALESCE(SUM(quantity), 0)
    INTO v_stock
    FROM batches
    WHERE item_id = p_item_id AND store_id = p_store_id;

    RETURN v_stock;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- TRIGGERS
-- ============================================================================

-- Trigger: Update updated_at for items
CREATE TRIGGER update_items_updated_at BEFORE UPDATE ON items
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Trigger: Update updated_at for stores
CREATE TRIGGER update_stores_updated_at BEFORE UPDATE ON stores
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Trigger: Update updated_at for users
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Trigger: Update updated_at for suppliers
CREATE TRIGGER update_suppliers_updated_at BEFORE UPDATE ON suppliers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Trigger: Update updated_at for purchase_orders
CREATE TRIGGER update_purchase_orders_updated_at BEFORE UPDATE ON purchase_orders
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

-- Enable RLS on all tables
ALTER TABLE stores ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE items ENABLE ROW LEVEL SECURITY;
ALTER TABLE batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_transfers ENABLE ROW LEVEL SECURITY;
ALTER TABLE sync_queue ENABLE ROW LEVEL SECURITY;

-- Stores policies
CREATE POLICY "Users can view active stores" ON stores FOR SELECT
    USING (is_active = TRUE);

CREATE POLICY "Admins can manage stores" ON stores FOR ALL
    USING (auth.jwt() ->> 'role' = 'admin');

-- Users policies
CREATE POLICY "Users can view themselves" ON users FOR SELECT
    USING (auth.uid() = id);

CREATE POLICY "Admins can view all users" ON users FOR SELECT
    USING (auth.jwt() ->> 'role' = 'admin');

CREATE POLICY "Admins can manage users" ON users FOR ALL
    USING (auth.jwt() ->> 'role' = 'admin');

-- Items policies (all authenticated users can view, admin/manager can modify)
CREATE POLICY "Authenticated users can view items" ON items FOR SELECT
    USING (auth.role() = 'authenticated');

CREATE POLICY "Admin and managers can manage items" ON items FOR ALL
    USING (auth.jwt() ->> 'role' IN ('admin', 'manager'));

-- Batches policies
CREATE POLICY "Users can view batches in their store" ON batches FOR SELECT
    USING (
        auth.role() = 'authenticated' AND
        (auth.jwt() ->> 'role' = 'admin' OR
         store_id::text = auth.jwt() ->> 'store_id')
    );

CREATE POLICY "Admin and managers can manage batches" ON batches FOR ALL
    USING (auth.jwt() ->> 'role' IN ('admin', 'manager'));

-- Stock movements policies
CREATE POLICY "Users can view stock movements in their store" ON stock_movements FOR SELECT
    USING (
        auth.role() = 'authenticated' AND
        (auth.jwt() ->> 'role' = 'admin' OR
         store_id::text = auth.jwt() ->> 'store_id')
    );

CREATE POLICY "Admin and managers can create stock movements" ON stock_movements FOR INSERT
    WITH CHECK (auth.jwt() ->> 'role' IN ('admin', 'manager', 'cashier'));

-- Suppliers policies
CREATE POLICY "Authenticated users can view suppliers" ON suppliers FOR SELECT
    USING (auth.role() = 'authenticated' AND is_active = TRUE);

CREATE POLICY "Admin and managers can manage suppliers" ON suppliers FOR ALL
    USING (auth.jwt() ->> 'role' IN ('admin', 'manager'));

-- Purchase orders policies
CREATE POLICY "Users can view purchase orders for their store" ON purchase_orders FOR SELECT
    USING (
        auth.role() = 'authenticated' AND
        (auth.jwt() ->> 'role' = 'admin' OR
         store_id::text = auth.jwt() ->> 'store_id')
    );

CREATE POLICY "Admin and managers can manage purchase orders" ON purchase_orders FOR ALL
    USING (auth.jwt() ->> 'role' IN ('admin', 'manager'));

-- Sales policies
CREATE POLICY "Users can view sales in their store" ON sales FOR SELECT
    USING (
        auth.role() = 'authenticated' AND
        (auth.jwt() ->> 'role' = 'admin' OR
         store_id::text = auth.jwt() ->> 'store_id')
    );

CREATE POLICY "Cashiers can create sales" ON sales FOR INSERT
    WITH CHECK (auth.jwt() ->> 'role' IN ('admin', 'manager', 'cashier'));

CREATE POLICY "Admins can update sales" ON sales FOR UPDATE
    USING (auth.jwt() ->> 'role' = 'admin');

-- Stock transfers policies
CREATE POLICY "Users can view stock transfers for their store" ON stock_transfers FOR SELECT
    USING (
        auth.role() = 'authenticated' AND
        (auth.jwt() ->> 'role' = 'admin' OR
         from_store_id::text = auth.jwt() ->> 'store_id' OR
         to_store_id::text = auth.jwt() ->> 'store_id')
    );

CREATE POLICY "Admin and managers can manage stock transfers" ON stock_transfers FOR ALL
    USING (auth.jwt() ->> 'role' IN ('admin', 'manager'));

-- Sync queue policies
CREATE POLICY "Users can view their own sync queue" ON sync_queue FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert to sync queue" ON sync_queue FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- ============================================================================
-- SEED DATA (Optional - for development)
-- ============================================================================

-- Insert default store
INSERT INTO stores (name, code, address, city, is_active) VALUES
    ('Main Store', 'MAIN', '123 Main Street', 'New York', TRUE),
    ('Branch Store', 'BRANCH', '456 Oak Avenue', 'Los Angeles', TRUE)
ON CONFLICT (code) DO NOTHING;

-- Note: Users will be created through Supabase Auth signup
-- The users table will be populated via triggers or application logic

COMMENT ON TABLE stores IS 'Stores/locations where inventory is held and sales occur';
COMMENT ON TABLE users IS 'Application users with role-based access';
COMMENT ON TABLE items IS 'Products/items available for sale';
COMMENT ON TABLE batches IS 'Inventory batches with quantity tracking per store';
COMMENT ON TABLE stock_movements IS 'Audit trail of all inventory movements';
COMMENT ON TABLE suppliers IS 'Vendor/supplier information';
COMMENT ON TABLE purchase_orders IS 'Purchase orders from suppliers';
COMMENT ON TABLE sales IS 'Completed sales transactions';
COMMENT ON TABLE stock_transfers IS 'Inter-store inventory transfers';
COMMENT ON TABLE sync_queue IS 'Queue for offline sync operations';
