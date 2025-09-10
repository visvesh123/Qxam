import supabase from '../supabase.js';

export const getRfid = async (req, res) => {
    
    const { rfid } = req.params


    const { data, error } = await supabase
    .from('rfid_mappings')
    .select(`
      student_id,
      students (student_id, ht_no, full_name, branch, year, semester)
    `)
    .eq('rfid_uid', rfid)
    .single()

  if (error || !data) {
    return res.status(404).json({ error: 'Student not found' })
  }

  res.json(data.students)
  };
  