-- Sample Seed Data for Inventory & POS System
-- Run this after running schema.sql

-- Sample Items
INSERT INTO items (name, sku, barcode, description, category, unit, cost_price, selling_price, reorder_level, tax_rate) VALUES
('Wireless Mouse', 'TECH-001', '1234567890123', 'Ergonomic wireless mouse with USB receiver', 'Electronics', 'pcs', 15.00, 29.99, 20, 10.00),
('USB-C Cable', 'TECH-002', '1234567890124', '6ft USB-C charging cable', 'Electronics', 'pcs', 3.00, 9.99, 50, 10.00),
('Notebook A4', 'STAT-001', '1234567890125', '200 pages ruled notebook', 'Stationery', 'pcs', 1.50, 4.99, 30, 5.00),
('Blue Pen', 'STAT-002', '1234567890126', 'Ballpoint pen blue ink', 'Stationery', 'pcs', 0.25, 0.99, 100, 5.00),
('Desk Lamp', 'FURN-001', '1234567890127', 'LED desk lamp with adjustable brightness', 'Furniture', 'pcs', 20.00, 49.99, 10, 10.00),
('Office Chair', 'FURN-002', '1234567890128', 'Ergonomic office chair with lumbar support', 'Furniture', 'pcs', 150.00, 299.99, 5, 10.00),
('Water Bottle', 'KITC-001', '1234567890129', '1L stainless steel water bottle', 'Kitchen', 'pcs', 8.00, 19.99, 25, 5.00),
('Coffee Mug', 'KITC-002', '1234567890130', 'Ceramic coffee mug 350ml', 'Kitchen', 'pcs', 3.00, 7.99, 40, 5.00),
('Laptop Bag', 'BAGS-001', '1234567890131', '15.6 inch laptop backpack', 'Bags', 'pcs', 25.00, 59.99, 15, 10.00),
('Phone Case', 'ACCS-001', '1234567890132', 'Protective phone case with kickstand', 'Accessories', 'pcs', 5.00, 14.99, 35, 10.00),
('Headphones', 'TECH-003', '1234567890133', 'Over-ear wireless headphones', 'Electronics', 'pcs', 40.00, 89.99, 12, 10.00),
('Power Bank', 'TECH-004', '1234567890134', '10000mAh portable charger', 'Electronics', 'pcs', 18.00, 39.99, 20, 10.00),
('Highlighter Set', 'STAT-003', '1234567890135', 'Set of 6 colored highlighters', 'Stationery', 'set', 2.50, 6.99, 25, 5.00),
('Sticky Notes', 'STAT-004', '1234567890136', 'Pack of 400 sticky notes', 'Stationery', 'pack', 1.00, 3.99, 60, 5.00),
('Desk Organizer', 'FURN-003', '1234567890137', 'Wooden desk organizer with compartments', 'Furniture', 'pcs', 12.00, 29.99, 15, 10.00),
('Monitor Stand', 'FURN-004', '1234567890138', 'Adjustable monitor riser', 'Furniture', 'pcs', 22.00, 49.99, 10, 10.00),
('Lunch Box', 'KITC-003', '1234567890139', 'Insulated lunch container', 'Kitchen', 'pcs', 10.00, 24.99, 20, 5.00),
('Travel Mug', 'KITC-004', '1234567890140', 'Insulated travel mug 500ml', 'Kitchen', 'pcs', 12.00, 27.99, 18, 5.00),
('Tote Bag', 'BAGS-002', '1234567890141', 'Canvas tote bag with zipper', 'Bags', 'pcs', 8.00, 19.99, 30, 5.00),
('Screen Protector', 'ACCS-002', '1234567890142', 'Tempered glass screen protector', 'Accessories', 'pcs', 3.00, 9.99, 45, 10.00)
ON CONFLICT (sku) DO NOTHING;

-- Add initial stock for Main Store
INSERT INTO batches (item_id, store_id, quantity, cost_price)
SELECT
    i.id,
    s.id,
    FLOOR(RANDOM() * 50 + 30),  -- Random quantity between 30-80
    i.cost_price
FROM items i
CROSS JOIN stores s
WHERE s.code = 'MAIN' AND i.is_active = TRUE
ON CONFLICT DO NOTHING;

-- Add initial stock for Branch Store (less stock)
INSERT INTO batches (item_id, store_id, quantity, cost_price)
SELECT
    i.id,
    s.id,
    FLOOR(RANDOM() * 30 + 10),  -- Random quantity between 10-40
    i.cost_price
FROM items i
CROSS JOIN stores s
WHERE s.code = 'BRANCH' AND i.is_active = TRUE
ON CONFLICT DO NOTHING;

-- Sample Suppliers
INSERT INTO suppliers (name, contact_person, email, phone, address, city, country, payment_terms, notes) VALUES
('Tech Supplies Inc', 'John Smith', 'john@techsupplies.com', '+1-555-0101', '123 Tech Street', 'New York', 'USA', 'Net 30', 'Primary electronics supplier'),
('Office Depot Pro', 'Sarah Johnson', 'sarah@officedepot.com', '+1-555-0102', '456 Office Ave', 'Los Angeles', 'USA', 'Net 15', 'Stationery and office supplies'),
('Furniture Direct', 'Mike Brown', 'mike@furnituredirect.com', '+1-555-0103', '789 Furniture Blvd', 'Chicago', 'USA', 'Net 45', 'Office furniture supplier'),
('Kitchen & More', 'Emily Davis', 'emily@kitchenmore.com', '+1-555-0104', '321 Kitchen Lane', 'Houston', 'USA', 'Net 30', 'Kitchen and household items'),
('Bags & Accessories Ltd', 'David Wilson', 'david@bagsacc.com', '+1-555-0105', '654 Fashion St', 'Miami', 'USA', 'Net 20', 'Bags and accessories')
ON CONFLICT DO NOTHING;

-- Sample Purchase Order (for reference)
DO $$
DECLARE
    supplier_id_var UUID;
    store_id_var UUID;
    item1_id UUID;
    item2_id UUID;
    item3_id UUID;
BEGIN
    -- Get IDs
    SELECT id INTO supplier_id_var FROM suppliers WHERE name = 'Tech Supplies Inc' LIMIT 1;
    SELECT id INTO store_id_var FROM stores WHERE code = 'MAIN' LIMIT 1;
    SELECT id INTO item1_id FROM items WHERE sku = 'TECH-001' LIMIT 1;
    SELECT id INTO item2_id FROM items WHERE sku = 'TECH-002' LIMIT 1;
    SELECT id INTO item3_id FROM items WHERE sku = 'TECH-003' LIMIT 1;

    -- Create PO
    IF supplier_id_var IS NOT NULL AND store_id_var IS NOT NULL THEN
        INSERT INTO purchase_orders (
            po_number,
            supplier_id,
            store_id,
            status,
            expected_date,
            subtotal,
            tax_amount,
            total,
            items
        ) VALUES (
            'PO-2024-001',
            supplier_id_var,
            store_id_var,
            'pending',
            NOW() + INTERVAL '7 days',
            1350.00,
            135.00,
            1485.00,
            jsonb_build_array(
                jsonb_build_object(
                    'item_id', item1_id,
                    'quantity', 50,
                    'unit_cost', 15.00,
                    'total', 750.00
                ),
                jsonb_build_object(
                    'item_id', item2_id,
                    'quantity', 100,
                    'unit_cost', 3.00,
                    'total', 300.00
                ),
                jsonb_build_object(
                    'item_id', item3_id,
                    'quantity', 10,
                    'unit_cost', 40.00,
                    'total', 400.00
                )
            )
        )
        ON CONFLICT (po_number) DO NOTHING;
    END IF;
END $$;

-- Create demo admin user (Note: This is just the profile. Auth user needs to be created via Supabase Auth)
-- Password: admin123
-- You'll need to create the auth user manually in Supabase dashboard first

COMMENT ON TABLE items IS 'Sample items added: 20 products across various categories';
COMMENT ON TABLE batches IS 'Initial stock added for both stores';
COMMENT ON TABLE suppliers IS 'Sample suppliers added: 5 vendors';
COMMENT ON TABLE purchase_orders IS 'Sample purchase order added';
