-- Tighten RLS policies for ToolMatrix tables, add status check constraint & partial index

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    WHERE n.nspname = 'public'
      AND t.relname = 'ai_tool_submissions'
      AND c.conname = 'ai_tool_submissions_status_check'
  ) THEN
    ALTER TABLE public.ai_tool_submissions
      ADD CONSTRAINT ai_tool_submissions_status_check
      CHECK (status IN ('pending', 'approved', 'rejected'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_ai_tool_submissions_approved_created
  ON public.ai_tool_submissions (created_at DESC)
  WHERE status = 'approved';

ALTER POLICY "Allow public read of subscribers count"
  ON public.ai_tool_subscribers
  USING (false);

ALTER POLICY "Anyone can subscribe to newsletter"
  ON public.ai_tool_subscribers
  WITH CHECK (
    length(trim(email)) >= 5
    AND position('@' in email) > 1
  );

ALTER POLICY "Public can view approved or all submissions"
  ON public.ai_tool_submissions
  USING (status = 'approved');

ALTER POLICY "Anyone can submit a tool"
  ON public.ai_tool_submissions
  WITH CHECK (
    status = 'pending'
    AND length(trim(name)) > 0
    AND length(trim(website_url)) > 0
    AND website_url ~* '^https?://'
  );

ALTER POLICY "Users can view their own favorites"
  ON public.ai_tool_favorites
  USING ((select auth.uid()) = user_id);

ALTER POLICY "Users can add their own favorites"
  ON public.ai_tool_favorites
  WITH CHECK ((select auth.uid()) = user_id);

ALTER POLICY "Users can remove their own favorites"
  ON public.ai_tool_favorites
  USING ((select auth.uid()) = user_id);
