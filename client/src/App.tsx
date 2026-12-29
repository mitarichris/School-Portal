import { useMemo } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/useAuth'
import { ProtectedRoute } from './components/common/ProtectedRoute'
import { Layout } from './components/layout/Layout'
import Login from './pages/auth/Login'

import AdminDashboard from './pages/admin/Dashboard'
import AdminUsers from './pages/admin/Users'

import AdminDepartments from './pages/admin/Departments'
import AdminAnnouncements from './pages/admin/Announcements'
import AdminTimetable from './pages/admin/Timetable'
import AdminStaffAttendance from './pages/admin/StaffAttendance'
import AdminAttendanceQr from './pages/admin/AttendanceQr'
import AttendanceScan from './pages/attendance/Scan'
import MyTimesheet from './pages/attendance/Timesheet'
import AdminTimesheet from './pages/admin/Timesheet'
import LeaveRequest from './pages/attendance/LeaveRequest'
import AdminLeaveRequests from './pages/admin/LeaveRequests'

import TeacherDashboard from './pages/teacher/Dashboard'
import TeacherCourses from './pages/teacher/Courses'
import TeacherAttendance from './pages/teacher/Attendance'
import TeacherTimetable from './pages/teacher/Timetable'
import TeacherAnnouncements from './pages/teacher/Announcements'

import StudentDashboard from './pages/student/Dashboard'
import StudentCourses from './pages/student/Courses'
import StudentCourseDetail from './pages/student/CourseDetail'
import StudentResults from './pages/student/Results'
import StudentAttendance from './pages/student/Attendance'
import StudentAnnouncements from './pages/student/Announcements'
import StudentTimetable from './pages/student/Timetable'

import ParentDashboard from './pages/parent/Dashboard'
import ParentChildren from './pages/parent/Children'
import ParentSchoolContacts from './pages/parent/SchoolContacts'
import ParentAnnouncements from './pages/parent/Announcements'

import DosDashboard from './pages/dos/Dashboard'
import DosStudents from './pages/dos/Students'
import DosTeachers from './pages/dos/Teachers'
import DosReportCards from './pages/dos/ReportCards'
import DosTimetable from './pages/dos/Timetable'
import DosStaffAttendance from './pages/dos/StaffAttendance'
import DosAnnouncements from './pages/dos/Announcements'

import DodDashboard from './pages/dod/Dashboard'
import DodDiscipline from './pages/dod/Discipline'
import DodStudents from './pages/dod/Students'
import DodAnnouncements from './pages/dod/Announcements'

import BursarDashboard from './pages/bursar/Dashboard'
import BursarTransactions from './pages/bursar/Transactions'
import BursarPayments from './pages/bursar/Payments'
import BursarAnnouncements from './pages/bursar/Announcements'

const layoutEl = <ProtectedRoute><Layout /></ProtectedRoute>

const adminDashboardEl = <ProtectedRoute roles={['ADMIN']}><AdminDashboard /></ProtectedRoute>
const adminUsersEl = <ProtectedRoute roles={['ADMIN']}><AdminUsers /></ProtectedRoute>

const adminDepartmentsEl = <ProtectedRoute roles={['ADMIN']}><AdminDepartments /></ProtectedRoute>
const adminAnnouncementsEl = <ProtectedRoute roles={['ADMIN']}><AdminAnnouncements /></ProtectedRoute>
const adminTimetableEl = <ProtectedRoute roles={['ADMIN']}><AdminTimetable /></ProtectedRoute>
const adminStaffAttendanceEl = <ProtectedRoute roles={['ADMIN']}><AdminStaffAttendance /></ProtectedRoute>
const adminAttendanceQrEl = <ProtectedRoute roles={['ADMIN']}><AdminAttendanceQr /></ProtectedRoute>
const attendanceScanEl = <ProtectedRoute roles={['DOS', 'DOD', 'BURSAR', 'TEACHER']}><AttendanceScan /></ProtectedRoute>
const myTimesheetEl = <ProtectedRoute roles={['DOS', 'DOD', 'BURSAR', 'TEACHER']}><MyTimesheet /></ProtectedRoute>
const adminTimesheetEl = <ProtectedRoute roles={['ADMIN']}><AdminTimesheet /></ProtectedRoute>
const leaveRequestEl = <ProtectedRoute roles={['DOS', 'DOD', 'BURSAR', 'TEACHER']}><LeaveRequest /></ProtectedRoute>
const adminLeaveRequestsEl = <ProtectedRoute roles={['ADMIN']}><AdminLeaveRequests /></ProtectedRoute>

const teacherDashboardEl = <ProtectedRoute roles={['TEACHER']}><TeacherDashboard /></ProtectedRoute>
const teacherCoursesEl = <ProtectedRoute roles={['TEACHER']}><TeacherCourses /></ProtectedRoute>
const teacherAttendanceEl = <ProtectedRoute roles={['TEACHER']}><TeacherAttendance /></ProtectedRoute>
const teacherTimetableEl = <ProtectedRoute roles={['TEACHER']}><TeacherTimetable /></ProtectedRoute>
const teacherAnnouncementsEl = <ProtectedRoute roles={['TEACHER']}><TeacherAnnouncements /></ProtectedRoute>

const studentDashboardEl = <ProtectedRoute roles={['STUDENT']}><StudentDashboard /></ProtectedRoute>
const studentCoursesEl = <ProtectedRoute roles={['STUDENT']}><StudentCourses /></ProtectedRoute>
const studentCourseDetailEl = <ProtectedRoute roles={['STUDENT']}><StudentCourseDetail /></ProtectedRoute>
const studentResultsEl = <ProtectedRoute roles={['STUDENT']}><StudentResults /></ProtectedRoute>
const studentAttendanceEl = <ProtectedRoute roles={['STUDENT']}><StudentAttendance /></ProtectedRoute>
const studentAnnouncementsEl = <ProtectedRoute roles={['STUDENT']}><StudentAnnouncements /></ProtectedRoute>
const studentTimetableEl = <ProtectedRoute roles={['STUDENT']}><StudentTimetable /></ProtectedRoute>

const parentDashboardEl = <ProtectedRoute roles={['PARENT']}><ParentDashboard /></ProtectedRoute>
const parentChildrenEl = <ProtectedRoute roles={['PARENT']}><ParentChildren /></ProtectedRoute>
const parentContactsEl = <ProtectedRoute roles={['PARENT']}><ParentSchoolContacts /></ProtectedRoute>
const parentAnnouncementsEl = <ProtectedRoute roles={['PARENT']}><ParentAnnouncements /></ProtectedRoute>

const dosDashboardEl = <ProtectedRoute roles={['DOS']}><DosDashboard /></ProtectedRoute>
const dosStudentsEl = <ProtectedRoute roles={['DOS']}><DosStudents /></ProtectedRoute>
const dosTeachersEl = <ProtectedRoute roles={['DOS']}><DosTeachers /></ProtectedRoute>
const dosReportCardsEl = <ProtectedRoute roles={['DOS']}><DosReportCards /></ProtectedRoute>
const dosTimetableEl = <ProtectedRoute roles={['DOS']}><DosTimetable /></ProtectedRoute>
const dosStaffAttendanceEl = <ProtectedRoute roles={['DOS']}><DosStaffAttendance /></ProtectedRoute>
const dosAnnouncementsEl = <ProtectedRoute roles={['DOS']}><DosAnnouncements /></ProtectedRoute>

const dodDashboardEl = <ProtectedRoute roles={['DOD']}><DodDashboard /></ProtectedRoute>
const dodDisciplineEl = <ProtectedRoute roles={['DOD']}><DodDiscipline /></ProtectedRoute>
const dodStudentsEl = <ProtectedRoute roles={['DOD']}><DodStudents /></ProtectedRoute>
const dodStaffAttendanceEl = <ProtectedRoute roles={['DOD']}><DosStaffAttendance /></ProtectedRoute>
const dodAnnouncementsEl = <ProtectedRoute roles={['DOD']}><DodAnnouncements /></ProtectedRoute>

const bursarDashboardEl = <ProtectedRoute roles={['BURSAR']}><BursarDashboard /></ProtectedRoute>
const bursarTransactionsEl = <ProtectedRoute roles={['BURSAR']}><BursarTransactions /></ProtectedRoute>
const bursarPaymentsEl = <ProtectedRoute roles={['BURSAR']}><BursarPayments /></ProtectedRoute>
const bursarAnnouncementsEl = <ProtectedRoute roles={['BURSAR']}><BursarAnnouncements /></ProtectedRoute>
const bursarStaffAttendanceEl = <ProtectedRoute roles={['BURSAR']}><DosStaffAttendance /></ProtectedRoute>

const wildcardEl = <Navigate to="/" />

function App() {
  const { user } = useAuth()

  const loginEl = useMemo(() => user ? <Navigate to={`/${user.role.toLowerCase()}/dashboard`} /> : <Login />, [user])
  const rootEl = useMemo(() => <Navigate to={user ? `/${user.role.toLowerCase()}/dashboard` : '/login'} />, [user])

  return (
    <Routes>
      <Route path="/login" element={loginEl} />

      <Route element={layoutEl}>
        <Route path="/admin/dashboard" element={adminDashboardEl} />
        <Route path="/admin/users" element={adminUsersEl} />

        <Route path="/admin/levels-trades" element={adminDepartmentsEl} />
        <Route path="/admin/announcements" element={adminAnnouncementsEl} />
        <Route path="/admin/timetable" element={adminTimetableEl} />
        <Route path="/admin/staff-attendance" element={adminStaffAttendanceEl} />
        <Route path="/admin/attendance-qr" element={adminAttendanceQrEl} />
        <Route path="/admin/timesheets" element={adminTimesheetEl} />
        <Route path="/admin/leave-requests" element={adminLeaveRequestsEl} />
        <Route path="/attendance/scan" element={attendanceScanEl} />
        <Route path="/attendance/timesheet" element={myTimesheetEl} />
        <Route path="/attendance/leave" element={leaveRequestEl} />

        <Route path="/teacher/dashboard" element={teacherDashboardEl} />
        <Route path="/teacher/courses" element={teacherCoursesEl} />
        <Route path="/teacher/notes" element={<Navigate to="/teacher/courses?tab=notes" replace />} />
        <Route path="/teacher/assignments" element={<Navigate to="/teacher/courses?tab=assignments" replace />} />
        <Route path="/teacher/exams" element={<Navigate to="/teacher/courses?tab=exams" replace />} />
        <Route path="/teacher/attendance" element={teacherAttendanceEl} />
        <Route path="/teacher/timetable" element={teacherTimetableEl} />
        <Route path="/teacher/announcements" element={teacherAnnouncementsEl} />

        <Route path="/student/dashboard" element={studentDashboardEl} />
        <Route path="/student/courses" element={studentCoursesEl} />
        <Route path="/student/courses/:id" element={studentCourseDetailEl} />
        <Route path="/student/notes" element={<Navigate to="/student/courses?tab=notes" replace />} />
        <Route path="/student/exams" element={<Navigate to="/student/courses?tab=exams" replace />} />
        <Route path="/student/assignments" element={<Navigate to="/student/courses?tab=assignments" replace />} />
        <Route path="/student/results" element={studentResultsEl} />
        <Route path="/student/attendance" element={studentAttendanceEl} />
        <Route path="/student/announcements" element={studentAnnouncementsEl} />
        <Route path="/student/timetable" element={studentTimetableEl} />

        <Route path="/parent/dashboard" element={parentDashboardEl} />
        <Route path="/parent/children" element={parentChildrenEl} />
        <Route path="/parent/school-contacts" element={parentContactsEl} />
        <Route path="/parent/announcements" element={parentAnnouncementsEl} />

        <Route path="/dos/dashboard" element={dosDashboardEl} />
        <Route path="/dos/students" element={dosStudentsEl} />
        <Route path="/dos/teachers" element={dosTeachersEl} />
        <Route path="/dos/report-cards" element={dosReportCardsEl} />
        <Route path="/dos/timetable" element={dosTimetableEl} />
        <Route path="/dos/staff-attendance" element={dosStaffAttendanceEl} />
        <Route path="/dos/announcements" element={dosAnnouncementsEl} />

        <Route path="/dod/dashboard" element={dodDashboardEl} />
        <Route path="/dod/discipline" element={dodDisciplineEl} />
        <Route path="/dod/students" element={dodStudentsEl} />
        <Route path="/dod/staff-attendance" element={dodStaffAttendanceEl} />
        <Route path="/dod/announcements" element={dodAnnouncementsEl} />

        <Route path="/bursar/dashboard" element={bursarDashboardEl} />
        <Route path="/bursar/transactions" element={bursarTransactionsEl} />
        <Route path="/bursar/payments" element={bursarPaymentsEl} />
        <Route path="/bursar/staff-attendance" element={bursarStaffAttendanceEl} />
        <Route path="/bursar/announcements" element={bursarAnnouncementsEl} />
      </Route>

      <Route path="/" element={rootEl} />
      <Route path="*" element={wildcardEl} />
    </Routes>
  )
}

export default App
