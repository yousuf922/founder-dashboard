import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const cloudConfigured = Boolean(url && anonKey);
export const supabase = cloudConfigured ? createClient(url, anonKey) : null;

const tableMap = {
  folders: "task_folders",
  tasks: "tasks",
  events: "calendar_events",
  posts: "linkedin_posts",
  activity: "daily_activity",
  reflections: "reflections",
  streaks: "streaks",
  weeklyReviews: "weekly_reviews",
};

export async function pullCloudData(userId) {
  const output = {};
  let hasData = false;
  for (const [key, table] of Object.entries(tableMap)) {
    const { data, error } = await supabase
      .from(table)
      .select("id,payload")
      .eq("user_id", userId);
    if (error) throw error;
    output[key] = (data || []).map((row) => ({ ...row.payload, id: row.id }));
    if (output[key].length) hasData = true;
  }
  const { data: settings, error } = await supabase
    .from("settings")
    .select("payload")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  if (settings?.payload) Object.assign(output, settings.payload);
  return { data: output, hasData };
}

export async function pushCloudData(userId, state) {
  for (const [key, table] of Object.entries(tableMap)) {
    const rows = (state[key] || []).map((item) => ({
      id: item.id,
      user_id: userId,
      payload: item,
      updated_at: new Date().toISOString(),
    }));
    if (rows.length) {
      const { error } = await supabase
        .from(table)
        .upsert(rows, { onConflict: "id" });
      if (error) throw error;
    }
    const ids = rows.map((row) => row.id);
    let deletion = supabase.from(table).delete().eq("user_id", userId);
    if (ids.length) deletion = deletion.not("id", "in", `(${ids.join(",")})`);
    const { error: deleteError } = await deletion;
    if (deleteError) throw deleteError;
  }
  const safeSettings = {
    name: state.name,
    theme: state.theme,
    claudeModel: state.claudeModel,
    claudeConnected: Boolean(state.claudeConnected),
    connections: state.connections,
    comments: state.comments,
    version: state.version,
  };
  const { error } = await supabase.from("settings").upsert(
    {
      user_id: userId,
      payload: safeSettings,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );
  if (error) throw error;
  await supabase.from("profiles").upsert(
    {
      id: userId,
      display_name: state.name,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" },
  );
}
