import { Link, NavLink, Route, Routes, useNavigate } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import { Protected } from './ui.jsx';
import { Courses, CourseDetail, Login, Register } from './pages/Public.jsx';
import { StudentHome, Support } from './pages/Student.jsx';
import { InstructorHome } from './pages/Instructor.jsx';
import { AdminHome } from './pages/Admin.jsx';

function Nav() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const links = {
    student: [['/student', 'My learning'], ['/student/support', 'Feedback & complaints']],
    instructor: [['/instructor', 'My course']],
    admin: [['/admin', 'Administration']],
  }[user?.role] || [];
  return (
    <header className="nav">
      <Link to="/" className="brand">Campus</Link>
      <nav>
        <NavLink to="/" end>Courses</NavLink>
        {links.map(([to, t]) => <NavLink key={to} to={to} end>{t}</NavLink>)}
      </nav>
      <div className="who">
        {user ? (
          <>
            <span>{user.name} <em>({user.role})</em></span>
            <button className="btn sm ghost" onClick={() => { logout(); nav('/'); }}>Sign out</button>
          </>
        ) : (
          <>
            <Link className="btn sm ghost" to="/login">Sign in</Link>
            <Link className="btn sm" to="/register">Create account</Link>
          </>
        )}
      </div>
    </header>
  );
}

export default function App() {
  return (
    <>
      <Nav />
      <main>
        <Routes>
          <Route path="/" element={<Courses />} />
          <Route path="/courses/:id" element={<CourseDetail />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/student" element={<Protected role="student"><StudentHome /></Protected>} />
          <Route path="/student/support" element={<Protected role="student"><Support /></Protected>} />
          <Route path="/instructor" element={<Protected role="instructor"><InstructorHome /></Protected>} />
          <Route path="/admin" element={<Protected role="admin"><AdminHome /></Protected>} />
          <Route path="*" element={<p>Page not found. <Link to="/">Back to courses</Link></p>} />
        </Routes>
      </main>
    </>
  );
}
