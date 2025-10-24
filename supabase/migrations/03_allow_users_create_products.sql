/*
# Allow authenticated users to create products

## Changes
1. Add policy to allow authenticated users to insert products into sku table
2. Users can create their own products after logging in

## Security
- Only authenticated users can create products
- All users can still read all products
- Only admins can update/delete any products

## Note
This migration needs to be applied when Supabase becomes available.
*/

-- Allow authenticated users to create products
CREATE POLICY "Authenticated users can create products" ON sku
  FOR INSERT TO authenticated
  WITH CHECK (true);
