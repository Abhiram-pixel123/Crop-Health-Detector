create policy "scan owner update" on storage.objects for update to authenticated
using (bucket_id = 'scans' and (auth.uid())::text = (storage.foldername(name))[1])
with check (bucket_id = 'scans' and (auth.uid())::text = (storage.foldername(name))[1]);