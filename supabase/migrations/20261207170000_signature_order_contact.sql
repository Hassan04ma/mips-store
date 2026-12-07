update public.settings
set value = jsonb_set(value, '{whatsapp}', '"212624529737"')
where key = 'contact' and value->>'whatsapp' = '212663368805';
