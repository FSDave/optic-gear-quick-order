ALTER TABLE public.products ADD COLUMN catalog_number text;
UPDATE public.products SET catalog_number = sku WHERE catalog_number IS NULL AND sku IS NOT NULL;
COMMENT ON COLUMN public.products.sku IS 'DEPRECATED: replaced by catalog_number';