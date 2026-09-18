import { createClient } from '@supabase/supabase-js'
import { parse } from 'csv-parse/sync'
import fs from 'fs'

const SUPABASE_URL = 'https://pbjswdnxgrvdfdsvtkdq.supabase.co'
const SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBianN3ZG54Z3J2ZGZkc3Z0a2RxIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4OTY5MDEzMywiZXhwIjoyMTA1MjY2MTMzfQ.WpRANZJUCA4vxqPlOFmy5PVMWwXmxNz5WNQ0NKGtEhw'   // from Settings → API, keep this private

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY)

const rows = parse(fs.readFileSync('roster.csv'), { columns: true, skip_empty_lines: true })

for (const row of rows) {
  const loginId = row.roll_no || row.emp_id
  const email = `${loginId.toLowerCase()}@nitt.edu`
  const tempPassword = loginId   // they log in with roll_no/emp_id as password first time

  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password: tempPassword,
    email_confirm: true,
    user_metadata: { full_name: row.full_name }
  })

  if (error) {
    console.error(`FAILED: ${loginId} — ${error.message}`)
    continue
  }

  const { error: profileError } = await supabase.from('profiles').insert({
    id: data.user.id,
    roll_no: row.roll_no || null,
    emp_id: row.emp_id || null,
    full_name: row.full_name,
    role: row.role,
    department: row.department,
    year: row.year ? parseInt(row.year) : null
  })

  if (profileError) {
    console.error(`PROFILE INSERT FAILED: ${loginId} — ${profileError.message}`)
    continue
  }

  console.log(`✓ created ${loginId}`)
}

console.log('Done.')