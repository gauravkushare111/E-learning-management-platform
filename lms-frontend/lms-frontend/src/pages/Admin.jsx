import { useState } from 'react';
import { http, unwrap, form } from '../api.js';
import { Async, Field, Notice, Tabs, money, useAct, useLoad } from '../ui.jsx';

export function AdminHome() {
  const [tab, setTab] = useState('courses');
  return (
    <>
      <h1>Administration</h1>
      <Tabs value={tab} onChange={setTab} tabs={[['courses', 'Courses'], ['instructors', 'Instructors'], ['students', 'Students'], ['complaints', 'Complaints']]} />
      {tab === 'courses' && <CoursesTab />}
      {tab === 'instructors' && <InstructorsTab />}
      {tab === 'students' && <StudentsTab />}
      {tab === 'complaints' && <ComplaintsTab />}
    </>
  );
}

const Confirm = (text) => window.confirm(text);

function CourseRow({ c, run }) {
  const [d, setD] = useState(c.duration || '');
  const [fees, setFees] = useState(c.fees ?? 0);
  return (
    <tr>
      <td>{c.name}</td>
      <td>{c.staff?.name || '—'}</td>
      <td><input value={d} aria-label="Duration" onChange={(e) => setD(e.target.value)} /></td>
      <td><input className="num" type="number" min="0" aria-label="Fees" value={fees} onChange={(e) => setFees(e.target.value)} /></td>
      <td className="act">
        <button className="btn sm" onClick={() => run(() => http.put('/courses/course/updateCourse', form({ id: c.id, duration: d, fees })), 'Course updated.')}>Save</button>
        <button className="btn sm ghost danger" onClick={() => Confirm(`Delete ${c.name}?`) && run(() => http.delete(`/courses/${c.id}`), 'Course deleted.')}>Delete</button>
      </td>
    </tr>
  );
}

function CoursesTab() {
  const q = useLoad(() => http.get('/courses/courses').then(unwrap));
  const staff = useLoad(() => http.get('/instructors').then(unwrap));
  const [msg, run] = useAct(q.reload);
  const empty = { name: '', description: '', duration: '', fees: '', syllabus: '', staff: '' };
  const [f, setF] = useState(empty);
  const [file, setFile] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const taken = new Set((q.data || []).map((c) => c.staff?.id));
  const free = (Array.isArray(staff.data) ? staff.data : []).filter((s) => s.role === 'INSTRUCTOR' && !taken.has(s.id));

  const add = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    Object.entries({ ...f, isActive: 1 }).forEach(([k, v]) => fd.append(k, v));
    if (file) fd.append('image', file);
    const ok = await run(() => http.post('/courses/addCourse', fd), 'Course added.');
    if (ok) { setF(empty); setFile(null); e.target.reset(); }
  };

  return (
    <>
      <Notice msg={msg} />
      <Async s={q} emptyText="No courses yet. Add the first one below.">
        {(list) => (
          <div className="scroll"><table>
            <thead><tr><th>Course</th><th>Instructor</th><th>Duration</th><th>Fees (₹)</th><th></th></tr></thead>
            <tbody>{list.map((c) => <CourseRow key={c.id} c={c} run={run} />)}</tbody>
          </table></div>
        )}
      </Async>
      <form className="panel inline" onSubmit={add}>
        <h2>Add a course</h2>
        <p className="muted">Each instructor can teach one course, so only instructors without a course are listed.</p>
        <div className="row3">
          <Field label="Name"><input required value={f.name} onChange={set('name')} /></Field>
          <Field label="Duration"><input required placeholder="e.g. 8 weeks" value={f.duration} onChange={set('duration')} /></Field>
          <Field label="Fees (₹)"><input required type="number" min="0" value={f.fees} onChange={set('fees')} /></Field>
        </div>
        <Field label="Description"><textarea required rows={2} value={f.description} onChange={set('description')} /></Field>
        <Field label="Syllabus"><textarea rows={3} value={f.syllabus} onChange={set('syllabus')} /></Field>
        <div className="row2">
          <Field label="Instructor">
            <select required value={f.staff} onChange={set('staff')}>
              <option value="">Choose an instructor</option>
              {free.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </Field>
          <Field label="Cover image"><input type="file" accept="image/*" required onChange={(e) => setFile(e.target.files[0])} /></Field>
        </div>
        <button className="btn">Add course</button>
      </form>
    </>
  );
}

function InstructorRow({ s, run }) {
  const [name, setName] = useState(s.name || '');
  const [mobile, setMobile] = useState(s.mobile || '');
  return (
    <tr>
      <td><input value={name} aria-label="Name" onChange={(e) => setName(e.target.value)} /></td>
      <td>{s.email}</td>
      <td><input value={mobile} aria-label="Mobile" onChange={(e) => setMobile(e.target.value)} /></td>
      <td>{s.role}</td>
      <td className="act">
        <button className="btn sm" onClick={() => run(() => http.put(`/instructors/${s.id}`, { name, mobile }), 'Saved.')}>Save</button>
        <button className="btn sm ghost danger" onClick={() => Confirm(`Delete ${s.name}?`) && run(() => http.delete(`/instructors/${s.id}`), 'Deleted.')}>Delete</button>
      </td>
    </tr>
  );
}

function InstructorsTab() {
  const q = useLoad(() => http.get('/instructors').then(unwrap));
  const [msg, run] = useAct(q.reload);
  return (
    <>
      <Notice msg={msg} />
      <Async s={q} emptyText="No staff accounts yet.">
        {(list) => (
          <div className="scroll"><table>
            <thead><tr><th>Name</th><th>Email</th><th>Mobile</th><th>Role</th><th></th></tr></thead>
            <tbody>{list.map((s) => <InstructorRow key={s.id} s={s} run={run} />)}</tbody>
          </table></div>
        )}
      </Async>
    </>
  );
}

function StudentsTab() {
  const q = useLoad(() => http.get('/student').then(unwrap));
  const [msg, run] = useAct(q.reload);
  return (
    <>
      <Notice msg={msg} />
      <Async s={q} emptyText="No students have registered yet.">
        {(list) => (
          <div className="scroll"><table>
            <thead><tr><th>Name</th><th>Email</th><th>Mobile</th><th>Courses</th><th></th></tr></thead>
            <tbody>
              {list.map((s) => (
                <tr key={s.id}>
                  <td>{s.name}</td><td>{s.email}</td><td>{s.mobile}</td>
                  <td>{(s.enrolledCourseList || []).map((c) => c.name).join(', ') || '—'}</td>
                  <td className="act"><button className="btn sm ghost danger" onClick={() => Confirm(`Delete ${s.name}?`) && run(() => http.delete(`/student/${s.id}`), 'Student deleted.')}>Delete</button></td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </Async>
    </>
  );
}

function ComplaintsTab() {
  const q = useLoad(() => http.get('/activity/complaints').then(unwrap));
  const stu = useLoad(() => http.get('/student').then(unwrap));
  const [msg, run] = useAct(q.reload);
  const who = (id) => (Array.isArray(stu.data) ? stu.data : []).find((s) => s.id === id)?.name || `Student #${id}`;
  return (
    <>
      <Notice msg={msg} />
      <Async s={q} emptyText="No complaints. Nothing needs attention.">
        {(list) => (
          <ul className="plain">
            {list.map((c) => (
              <li key={c.id}>
                <p>{c.complaint}</p>
                <span className="muted">from {who(c.studentId)}</span>
                <button className="btn sm ghost" onClick={() => run(() => http.delete(`/activity/complaint/${c.id}`), 'Complaint resolved.')}>Mark resolved</button>
              </li>
            ))}
          </ul>
        )}
      </Async>
    </>
  );
}
