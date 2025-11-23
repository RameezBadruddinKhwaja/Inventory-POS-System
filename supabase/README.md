# Supabase Database Setup

## Initial Setup

1. **Create a Supabase Project**
   - Go to [https://supabase.com](https://supabase.com)
   - Create a new project
   - Note down your project URL and anon key

2. **Run the Schema**
   - Open the SQL Editor in your Supabase dashboard
   - Copy the contents of `schema.sql`
   - Execute the SQL script

3. **Configure Environment Variables**
   ```bash
   cp .env.example .env
   ```

   Update `.env` with your Supabase credentials:
   ```
   NEXT_PUBLIC_SUPABASE_URL=your-project-url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
   ```

## Database Structure

### Core Tables

- **stores**: Physical store locations
- **users**: System users with role-based access
- **items**: Product catalog
- **batches**: Inventory quantities per store
- **stock_movements**: Audit trail of inventory changes
- **suppliers**: Vendor information
- **purchase_orders**: Orders from suppliers
- **sales**: Sales transactions
- **stock_transfers**: Inter-store transfers
- **sync_queue**: Offline sync queue

### Views

- **stock_levels**: Current stock per item per store
- **daily_sales_summary**: Daily sales aggregation

### Security

Row Level Security (RLS) is enabled on all tables with policies based on user roles:

- **admin**: Full access to all data
- **manager**: Can manage inventory, suppliers, and view reports
- **cashier**: Can process sales and view inventory
- **viewer**: Read-only access

## Roles

Create user roles in your application:

```sql
-- Example: Creating a user record after signup
INSERT INTO users (id, email, full_name, role, store_id)
VALUES (
  auth.uid(),
  'user@example.com',
  'John Doe',
  'cashier',
  'store-uuid-here'
);
```

## Testing the Setup

After running the schema, you should have:

1. ✅ Two default stores (Main Store, Branch Store)
2. ✅ All tables with proper indexes
3. ✅ RLS policies enabled
4. ✅ Triggers for updated_at timestamps
5. ✅ Views for reporting

## Backup and Migrations

Always backup your database before making schema changes:

```bash
# Using Supabase CLI
supabase db dump > backup.sql
```

## Need Help?

- [Supabase Documentation](https://supabase.com/docs)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
