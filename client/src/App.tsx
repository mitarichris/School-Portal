import { useMemo } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/useAuth'
import { ProtectedRoute } from './components/common/ProtectedRoute'
import { Layout } from './components/layout/Layout'
import Login from './pages/auth/Login'
import Register from './pages/auth/Register'

import AdminDashboard from './pages/admin/Dashboard'
import AdminUsers from './pages/admin/Users'
import AdminStudents from './pages/admin/Students'
import AdminTeachers from './pages/admin/Teachers'
import AdminClasses from './pages/admin/Classes'
import AdminDepartments from './pages/admin/Departments'
import AdminCourses from './pages/admin/Courses'
import AdminAnnouncements from './pages/admin/Announcements'
import AdminParents from './pages/admin/Parents'

import TeacherDashboard from './pages/teacher/Dashboard'
import TeacherCourses from './pages/teacher/Courses'
import TeacherNotes from './pages/teacher/Notes'
import TeacherAssignments from './pages/teacher/Assignments'
import TeacherExams from './pages/teacher/Exams'
import TeacherAttendance from './pages/teacher/Attendance'

import StudentDashboard from './pages/student/Dashboard'
import StudentCourses from './pages/student/Courses'
import StudentCourseDetail from './pages/student/CourseDetail'
import StudentAssignments from './pages/student/Assignments'
import StudentResults from './pages/student/Results'
import StudentAttendance from './pages/student/Attendance'

import ParentDashboard from './pages/parent/Dashboard'
import ParentChildren from './pages/parent/Children'

const layoutEl = <ProtectedRoute><Layout /></ProtectedRoute>

const adminDashboardEl = <ProtectedRoute roles={['ADMIN']}><AdminDashboard /></ProtectedRoute>
const adminUsersEl = <ProtectedRoute roles={['ADMIN']}><AdminUsers /></ProtectedRoute>
const adminStudentsEl = <ProtectedRoute roles={['ADMIN']}><AdminStudents /></ProtectedRoute>
const adminTeachersEl = <ProtectedRoute roles={['ADMIN']}><AdminTeachers /></ProtectedRoute>
const adminClassesEl = <ProtectedRoute roles={['ADMIN']}><AdminClasses /></ProtectedRoute>
const adminDepartmentsEl = <ProtectedRoute roles={['ADMIN']}><AdminDepartments /></ProtectedRoute>
const adminCoursesEl = <ProtectedRoute roles={['ADMIN']}><AdminCourses /></ProtectedRoute>
const adminAnnouncementsEl = <ProtectedRoute roles={['ADMIN']}><AdminAnnouncements /></ProtectedRoute>
const adminParentsEl = <ProtectedRoute roles={['ADMIN']}><AdminParents /></ProtectedRoute>

const teacherDashboardEl = <ProtectedRoute roles={['TEACHER']}><TeacherDashboard /></ProtectedRoute>
const teacherCoursesEl = <ProtectedRoute roles={['TEACHER']}><TeacherCourses /></ProtectedRoute>
const teacherNotesEl = <ProtectedRoute roles={['TEACHER']}><TeacherNotes /></ProtectedRoute>
const teacherAssignmentsEl = <ProtectedRoute roles={['TEACHER']}><TeacherAssignments /></ProtectedRoute>
const teacherExamsEl = <ProtectedRoute roles={['TEACHER']}><TeacherExams /></ProtectedRoute>
const teacherAttendanceEl = <ProtectedRoute roles={['TEACHER']}><TeacherAttendance /></ProtectedRoute>

const studentDashboardEl = <ProtectedRoute roles={['STUDENT']}><StudentDashboard /></ProtectedRoute>
const studentCoursesEl = <ProtectedRoute roles={['STUDENT']}><StudentCourses /></ProtectedRoute>
const studentCourseDetailEl = <ProtectedRoute roles={['STUDENT']}><StudentCourseDetail /></ProtectedRoute>
const studentAssignmentsEl = <ProtectedRoute roles={['STUDENT']}><StudentAssignments /></ProtectedRoute>
const studentResultsEl = <ProtectedRoute roles={['STUDENT']}><StudentResults /></ProtectedRoute>
const studentAttendanceEl = <ProtectedRoute roles={['STUDENT']}><StudentAttendance /></ProtectedRoute>

const parentDashboardEl = <ProtectedRoute roles={['PARENT']}><ParentDashboard /></ProtectedRoute>
const parentChildrenEl = <ProtectedRoute roles={['PARENT']}><ParentChildren /></ProtectedRoute>

const wildcardEl = <Navigate to="/" />

function App() {
  const { user } = useAuth()

  const loginEl = useMemo(() => user ? <Navigate to={`/${user.role.toLowerCase()}/dashboard`} /> : <Login />, [user])
  const registerEl = useMemo(() => user ? <Navigate to={`/${user.role.toLowerCase()}/dashboard`} /> : <Register />, [user])
  const rootEl = useMemo(() => <Navigate to={user ? `/${user.role.toLowerCase()}/dashboard` : '/login'} />, [user])

  return (
    <Routes>
      <Route path="/login" element={loginEl} />
      <Route path="/register" element={registerEl} />

      <Route element={layoutEl}>
        <Route path="/admin/dashboard" element={adminDashboardEl} />
        <Route path="/admin/users" element={adminUsersEl} />
        <Route path="/admin/students" element={adminStudentsEl} />
        <Route path="/admin/teachers" element={adminTeachersEl} />
        <Route path="/admin/classes" element={adminClassesEl} />
        <Route path="/admin/departments" element={adminDepartmentsEl} />
        <Route path="/admin/courses" element={adminCoursesEl} />
        <Route path="/admin/announcements" element={adminAnnouncementsEl} />
        <Route path="/admin/parents" element={adminParentsEl} />

        <Route path="/teacher/dashboard" element={teacherDashboardEl} />
        <Route path="/teacher/courses" element={teacherCoursesEl} />
        <Route path="/teacher/notes" element={teacherNotesEl} />
        <Route path="/teacher/assignments" element={teacherAssignmentsEl} />
        <Route path="/teacher/exams" element={teacherExamsEl} />
        <Route path="/teacher/attendance" element={teacherAttendanceEl} />

        <Route path="/student/dashboard" element={studentDashboardEl} />
        <Route path="/student/courses" element={studentCoursesEl} />
        <Route path="/student/courses/:id" element={studentCourseDetailEl} />
        <Route path="/student/assignments" element={studentAssignmentsEl} />
        <Route path="/student/results" element={studentResultsEl} />
        <Route path="/student/attendance" element={studentAttendanceEl} />

        <Route path="/parent/dashboard" element={parentDashboardEl} />
        <Route path="/parent/children" element={parentChildrenEl} />
      </Route>

      <Route path="/" element={rootEl} />
      <Route path="*" element={wildcardEl} />
    </Routes>
  )
}

export default App
