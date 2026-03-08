import { createClient } from '@supabase/supabase-js';
import { projectId, publicAnonKey, serviceRoleKey } from '../../../utils/supabase/info';

// export const supabase = createClient(
//   `https://${projectId}.supabase.co`,
//   publicAnonKey
// );

export const supabase = createClient(
  `https://${projectId}.supabase.co`,
  serviceRoleKey
);

export const API_URL = `https://${projectId}.supabase.co/functions/v1/make-server-67963471`;
