import { useState } from 'react';
import { Link } from 'react-router-dom';
import { http, unwrap } from '../api.js';
import { useAuth } from '../auth.jsx';
import { Async, Field, Notice, fmt, money, useAct, useLoad } from '../ui.jsx';

const Marks = ({ v }) => (v ? <strong>{v}</strong> : <span className="muted">Not graded</span>);

export function StudentHome() {
  const { user } = useAuth();
  const courses = useLoad(() => http.get(`/student/enrolledcourses/${user.id}`).then(unwrap));
  const asg = useLoad(() => http.get(`/activity/student/assignment/${user.id}`).then(unwrap));
  const tst = useLoad(() => http.get(`/activity/student/test/${user.id}`).then(unwrap));
  return (
    <>
      <h1>Hello, {user.name}</h1>

      <h2>Your courses</h2>
      <Async s={courses} emptyText="You have not enrolled in any course yet.">
        {(list) => (
          <div className="grid">
            {list.map((c) => (
              <Link key={c.id} to={`/courses/${c.id}`} className="card pad">
                <h3>{c.name}</h3>
                <p className="muted clamp">{c.description}</p>
                <p className="meta"><span>{c.duration}</span><strong>{money(c.fees)}</strong></p>
              </Link>
            ))}
          </div>
        )}
      </Async>

      <h2>Assignments</h2>
      <Async s={asg} emptyText="No assignments have been set for you.">
        {(list) => (
          <div className="scroll"><table>
            <thead><tr><th>Assignment</th><th>Due</th><th>Marks</th></tr></thead>
            <tbody>{list.map((a) => <tr key={a.id}><td>{a.name}</td><td>{fmt(a.endDate)}</td><td><Marks v={a.marks} /></td></tr>)}</tbody>
          </table></div>
        )}
      </Async>

      <h2>Tests</h2>
      <Async s={tst} emptyText="No tests have been scheduled for you.">
        {(list) => (
          <div className="scroll"><table>
            <thead><tr><th>Test</th><th>Date</th><th>Marks</th></tr></thead>
            <tbody>{list.map((t) => <tr key={t.id}><td>{t.name}</td><td>{fmt(t.endDate)}</td><td><Marks v={t.marks} /></td></tr>)}</tbody>
          </table></div>
        )}
      </Async>
    </>
  );
}

export function Support() {
  const { user } = useAuth();
  const staff = useLoad(() => http.get('/instructors').then(unwrap));
  const [staffNo, setStaffNo] = useState('');
  const [fb, setFb] = useState('');
  const [cp, setCp] = useState('');
  const [m1, run1] = useAct();
  const [m2, run2] = useAct();

  const sendFeedback = async (e) => {
    e.preventDefault();
    const ok = await run1(() => http.post('/student/addfeedback', { feedback: fb, studentno: user.id, staffno: Number(staffNo) }), 'Feedback sent.');
    if (ok) setFb('');
  };
  const sendComplaint = async (e) => {
    e.preventDefault();
    const ok = await run2(() => http.post('/student/addcomplaint', { studentId: user.id, complaint: cp }), 'Complaint sent to the administrator.');
    if (ok) setCp('');
  };

  return (
    <div className="two">
      <form className="panel" onSubmit={sendFeedback}>
        <h2>Give feedback to an instructor</h2>
        <Field label="Instructor">
          <select required value={staffNo} onChange={(e) => setStaffNo(e.target.value)}>
            <option value="">Choose an instructor</option>
            {(staff.data || []).filter((s) => s.role === 'INSTRUCTOR').map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </Field>
        <Field label="Your feedback"><textarea required rows={4} value={fb} onChange={(e) => setFb(e.target.value)} /></Field>
        <Notice msg={m1} />
        <button className="btn">Send feedback</button>
      </form>
      <form className="panel" onSubmit={sendComplaint}>
        <h2>Raise a complaint</h2>
        <Field label="What went wrong?"><textarea required rows={4} value={cp} onChange={(e) => setCp(e.target.value)} /></Field>
        <Notice msg={m2} />
        <button className="btn">Send complaint</button>
      </form>
    </div>
  );
}
