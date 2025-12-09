import express from "express";
import { createClient } from "@supabase/supabase-js";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc.js";
import timezone from "dayjs/plugin/timezone.js";
import dotenv from 'dotenv'


dotenv.config()
dayjs.extend(utc);
dayjs.extend(timezone);

const app = express();
app.use(express.json());

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY // use service role key
);

// API: Mark attendance
app.get("/mark-attendance", async (req, res) => {
    try {
      const rfid_uid = req.query.rfid_uid;
      console.log(rfid_uid)
      if (!rfid_uid) {
        return res.status(400).json({ error: "Missing RFID UID" });
      }
  
      // 1. Fetch student_id, name, ht_no
      const { data: studentData, error: studentError } = await supabase
        .from("rfid_mappings")
        .select("student_id, students(full_name, ht_no)")
        .eq("rfid_uid", rfid_uid)
        .single();
      console.log(studentData)
      if (studentError || !studentData) {
        return res.status(404).json({ error: "Student not found" });
      }
      
      const studentId = studentData.student_id;
      const studentName = studentData.students.full_name;
      const htno = studentData.students.ht_no;
  
      // 2. Get current IST date + time
      const nowIST = dayjs().tz("Asia/Kolkata");
      const currentDate = nowIST.format("YYYY-MM-DD");
      const currentTime = nowIST.format("HH:mm:ss");
  
      // 3. Find today's exams with course info
      const { data: examData, error: examError } = await supabase
        .from("examinations")
        .select(
          "exam_id, exam_type, exam_date, start_time, end_time, venue, courses(course_code, course_name)"
        )
        .eq("exam_date", currentDate);
  
      if (examError) return res.status(500).json({ error: examError.message });
  
      // 4. Get student's attendance rows
      const { data: attendanceData } = await supabase
        .from("exam_attendance")
        .select("exam_id")
        .eq("student_id", studentId);
  
      const studentExamIds = attendanceData?.map((a) => a.exam_id) || [];
  
      // 5. Match valid exam
      const validExam = examData?.find(
        (exam) =>
          studentExamIds.includes(exam.exam_id) &&
          currentTime >= exam.start_time &&
          currentTime <= exam.end_time
      );
  
      if (!validExam) {
        return res.status(404).json({ error: "No valid exam found" });
      }
  
      // 6. Update attendance
      const { data: updated, error: updateError } = await supabase
        .from("exam_attendance")
        .update({ status: "Present", marked_at: new Date().toISOString() })
        .eq("student_id", studentId)
        .eq("exam_id", validExam.exam_id)
        .select()
        .single();
  
      if (updateError) {
        return res.status(500).json({ error: updateError.message });
      }
  
      // 7. Send full details
    //   res.json({
    //     message: "Attendance marked successfully",
    //     student: {
    //       name: studentName,
    //       htno: htno,
    //     },
    //     exam: {
    //       course_code: validExam.courses.course_code,
    //       course_name: validExam.courses.course_name,
    //       type: validExam.exam_type,
    //       date: validExam.exam_date,
    //       start_time: validExam.start_time,
    //       end_time: validExam.end_time,
    //       venue: validExam.venue,
    //     },
    //     attendance: updated,
    //   });

      res.json({
        message: "Attendance marked successfully",
        student_name: studentName ,
        htno: htno,
        course_code: validExam.courses.course_code,
        course_name: validExam.courses.course_name,
        exam_type: validExam.exam_type,
        exam_date: validExam.exam_date,
        start_time: validExam.start_time,
        end_time: validExam.end_time,
        venue: validExam.venue,
        attendance : updated.status
      });
      
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });
  

  app.get("/mark-attendance-manual", async (req, res) => {
    try {
      const idno = req.query.idno;
      console.log(idno)
      if (!idno) {
        return res.status(400).json({ error: "Missing HTNO " });
      }
  
      // 1. Fetch student_id, name, ht_no
      const { data: studentData, error: studentError } = await supabase
      .from("students")
      .select("student_id, full_name, ht_no")
      .eq("ht_no", idno )
      .single();
    console.log(studentData)
    
      console.log(studentData)
      if (studentError || !studentData) {
        return res.status(404).json({ error: "Student not found" });
      }
      
      const studentId = studentData.student_id;
      const studentName = studentData.full_name;
      const htno = studentData.ht_no;
  
      // 2. Get current IST date + time
      const nowIST = dayjs().tz("Asia/Kolkata");
      const currentDate = nowIST.format("YYYY-MM-DD");
      const currentTime = nowIST.format("HH:mm:ss");
  
      // 3. Find today's exams with course info
      const { data: examData, error: examError } = await supabase
        .from("examinations")
        .select(
          "exam_id, exam_type, exam_date, start_time, end_time, venue, courses(course_code, course_name)"
        )
        .eq("exam_date", currentDate);
  
      if (examError) return res.status(500).json({ error: examError.message });
  
      // 4. Get student's attendance rows
      const { data: attendanceData } = await supabase
        .from("exam_attendance")
        .select("exam_id")
        .eq("student_id", studentId);
  
      const studentExamIds = attendanceData?.map((a) => a.exam_id) || [];
  
      // 5. Match valid exam
      const validExam = examData?.find(
        (exam) =>
          studentExamIds.includes(exam.exam_id) &&
          currentTime >= exam.start_time &&
          currentTime <= exam.end_time
      );
  
      if (!validExam) {
        return res.status(404).json({ error: "No valid exam found" });
      }
  
      // 6. Update attendance
      const { data: updated, error: updateError } = await supabase
        .from("exam_attendance")
        .update({ status: "Present", marked_at: new Date().toISOString() })
        .eq("student_id", studentId)
        .eq("exam_id", validExam.exam_id)
        .select()
        .single();
  
      if (updateError) {
        return res.status(500).json({ error: updateError.message });
      }
  
      // 7. Send full details
    //   res.json({
    //     message: "Attendance marked successfully",
    //     student: {
    //       name: studentName,
    //       htno: htno,
    //     },
    //     exam: {
    //       course_code: validExam.courses.course_code,
    //       course_name: validExam.courses.course_name,
    //       type: validExam.exam_type,
    //       date: validExam.exam_date,
    //       start_time: validExam.start_time,
    //       end_time: validExam.end_time,
    //       venue: validExam.venue,
    //     },
    //     attendance: updated,
    //   });

      res.json({
        message: "Attendance marked successfully",
        student_name: studentName ,
        htno: htno,
        course_code: validExam.courses.course_code,
        course_name: validExam.courses.course_name,
        exam_type: validExam.exam_type,
        exam_date: validExam.exam_date,
        start_time: validExam.start_time,
        end_time: validExam.end_time,
        venue: validExam.venue,
        attendance : updated.status
      });
      
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

app.listen(3000, () =>
  console.log("✅ Server running on http://localhost:3000")
);
