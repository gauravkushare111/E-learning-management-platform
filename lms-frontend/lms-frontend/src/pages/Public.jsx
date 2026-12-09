import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { http, unwrap, form } from '../api.js';
import { useAuth } from '../auth.jsx';
import { Async, Cover, Field, Notice, money, useAct, useLoad } from '../ui.jsx';

export function Courses() {
  const q = useLoad(() => http.get('/courses/courses').then(unwrap));
  const [term, setTerm] = useState('');
  return (
    <>
      <h1>Find a course</h1>
      <p className="lead">Browse what is on offer, then sign in as a student to enrol.</p>
      <input className="search" placeholder="Search by course name" value={term} onChange={(e) => setTerm(e.target.value)} aria-label="Search courses" />
      <Async s={q} emptyText="No courses have been published yet.">
        {(list) => (
          <div className="grid">
            {list.filter((c) => c.name?.toLowerCase().includes(term.toLowerCase())).map((c) => (
              <Link key={c.id} to={`/courses/${c.id}`} className="card course">
                <Cover course={c} />
                <div className="body">
                  <h3>{c.name}</h3>
                  <p className="muted clamp">{c.description}</p>
                  <p className="meta"><span>{c.duration}</span><strong>{money(c.fees)}</strong></p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </Async>
    </>
  );
}

export function CourseDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const course = useLoad(() => http.get(`/courses/${id}`).then(unwrap), [id]);
  const mine = useLoad(
    () => (user?.role === 'student' ? http.get(`/student/enrolledcourses/${user.id}`).then(unwrap) : Promise.resolve([])),
    [id, user?.id]
  );
  const [msg, run] = useAct(mine.reload);
  const c = course.data;
  const enrolled = (mine.data || []).some((x) => x.id === Number(id));
  return (
    <Async s={course}>
      {() => (
        <article className="detail">
          <Cover course={c} />
          <div>
            <h1>{c.name}</h1>
            <p className="meta"><span>{c.duration}</span><strong>{money(c.fees)}</strong><span>Instructor: {c.staff?.name || 'to be announced'}</span></p>
            <p>{c.description}</p>
            <h2>Syllabus</h2>
            <p className="pre">{c.syllabus || 'The syllabus has not been added yet.'}</p>
            <Notice msg={msg} />
            {user?.role === 'student' && (
              <button className="btn" disabled={enrolled} onClick={() => run(() => http.put(`/student/${user.id}/${id}`), 'You are enrolled.')}>
                {enrolled ? 'You are enrolled' : 'Enrol in this course'}
              </button>
            )}
            {!user && <p><Link to="/login">Sign in</Link> as a student to enrol.</p>}
          </div>
        </article>
      )}
    </Async>
  );
}

export function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [mode, setMode] = useState('student');
  const [f, setF] = useState({ email: '', password: '' });
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      const u = await http.post(mode === 'student' ? '/student/signin' : '/staff/signin', f).then(unwrap);
      if (!u?.id) throw new Error('bad');
      const role = mode === 'student' ? 'student' : String(u.role || '').toLowerCase();
      login({ role, id: u.id, name: u.name, email: u.email });
      nav(role === 'student' ? '/student' : role === 'admin' ? '/admin' : '/instructor');
    } catch {
      setErr('The email or password is incorrect.');
    }
  };

  return (
    <form className="panel narrow" onSubmit={submit}>
      <h1>Sign in</h1>
      <div className="seg">
        <button type="button" className={mode === 'student' ? 'on' : ''} onClick={() => setMode('student')}>Student</button>
        <button type="button" className={mode === 'staff' ? 'on' : ''} onClick={() => setMode('staff')}>Instructor or admin</button>
      </div>
      <Field label="Email"><input type="email" required value={f.email} onChange={set('email')} /></Field>
      <Field label="Password"><input type="password" required value={f.password} onChange={set('password')} /></Field>
      {err && <p className="notice err">{err}</p>}
      <button className="btn">Sign in</button>
      <p className="muted">New here? <Link to="/register">Create an account</Link></p>
    </form>
  );
}

export function Register() {
  const nav = useNavigate();
  const [kind, setKind] = useState('student');
  const [f, setF] = useState({ name: '', email: '', password: '', mobile: '', address: '', gender: 'Male', dob: '' });
  const [msg, run] = useAct();
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const ok = await run(
      () =>
        kind === 'student'
          ? http.post('/student/signup', form(f))
          : http.post('/instructor/signup', form({ name: f.name, email: f.email, password: f.password, mobile: f.mobile, role: 'INSTRUCTOR', earning: 0 })),
      'Account created. You can sign in now.'
    );
    if (ok) setTimeout(() => nav('/login'), 900);
  };

  return (
    <form className="panel narrow" onSubmit={submit}>
      <h1>Create an account</h1>
      <div className="seg">
        <button type="button" className={kind === 'student' ? 'on' : ''} onClick={() => setKind('student')}>Student</button>
        <button type="button" className={kind === 'instructor' ? 'on' : ''} onClick={() => setKind('instructor')}>Instructor</button>
      </div>
      <Field label="Full name"><input required value={f.name} onChange={set('name')} /></Field>
      <Field label="Email"><input type="email" required value={f.email} onChange={set('email')} /></Field>
      <Field label="Password"><input type="password" required minLength={4} value={f.password} onChange={set('password')} /></Field>
      <Field label="Mobile"><input required value={f.mobile} onChange={set('mobile')} /></Field>
      {kind === 'student' && (
        <>
          <Field label="Address"><input required value={f.address} onChange={set('address')} /></Field>
          <div className="row2">
            <Field label="Gender">
              <select value={f.gender} onChange={set('gender')}><option>Male</option><option>Female</option><option>Other</option></select>
            </Field>
            <Field label="Date of birth"><input type="date" required value={f.dob} onChange={set('dob')} /></Field>
          </div>
        </>
      )}
      <Notice msg={msg} />
      <button className="btn">Create account</button>
    </form>
  );
}
