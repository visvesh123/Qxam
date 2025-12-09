import { supabase } from "./supabase.js";


const { data, error } = await supabase
  .from("students")        // any table
  .select("*")
  .limit(1);
console.log(data)
if (error) {
  console.log("❌ Not connected:", error);
} else {
  console.log("✅ Supabase is connected!");
}
