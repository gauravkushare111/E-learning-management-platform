import { useState } from 'react';
import { http, unwrap } from '../api.js';
import { useAuth } from '../auth.jsx';
import { Async, Cover, Field, Notice, Tabs, fmt, money, useAct, useLoad } from '../ui.jsx';

export function InstructorHome() {
  const { user } = useAuth();
  const courses = useLoad(() => http.get('/courses/courses').then(unwrap));
  const course = (courses.data || []).find((c) => c.staff?.id === user.id);
  return (
    <Async s={courses}>
      {() =>
        course ? (
          <>
            <header className="hero-row">
              <Cover course={course} />
              <div>
                <h1>{course.name}</h1>
                <p className="meta"><span>{course.duration}</span><strong>{money(course.fees)}</strong></p>
                <p className="muted">{course.description}</p>
              </div>
            </header>
            <Work course={course} user={user} />
          </>
        ) : (
          <>
            <h1>No course assigned yet</h1>
            <p className="lead">An administrator needs to create a course with you as its instructor. Come back after that.</p>
          </>
        )
      }
    </Async>
  );
}

function GradeRow({ item, who, onSave, onDelete }) {
  const [m, setM] = useState(item.marks ?? 0);
  return (
    <tr>
      <td>{who}</td><td>{item.name}</td><td>{fmt(item.endDate)}</td>
      <td><input className="num" type="number" min="0" aria-label="Marks" value={m} onChange={(e) => setM(e.target.value)} /></td>
      <td className="act">
        <button className="btn sm" onClick={() => onSave(Number(m))}>Save marks</button>
        <button className="btn sm ghost danger" onClick={onDelete}>Delete</button>
      </td>
    </tr>
  );
}

function Work({ course, user }) {
  const [tab, setTab] = useState('assignments');
  const asg = useLoad(() => http.get(`/activity/course/assignment/${user.id}`).then(unwrap));
  const tst = useLoad(() => http.get(`/activity/course/test/${user.id}`).then(unwrap));
  const stu = useLoad(() => http.get('/student').then(unwrap));
  const fb = useLoad(() => http.get(`/instructors/feedback/${user.id}`).then(unwrap));
  const [msg, run] = useAct(() => { asg.reload(); tst.reload(); });
  const all = Array.isArray(stu.data) ? stu.data : [];
  const enrolled = all.filter((s) => (s.enrolledCourseList || []).some((c) => c.id === course.id));
  const who = (id) => all.find((s) => s.id === id)?.name || `Student #${id}`;

  const table = (s, base, kind) => (
    <Async s={s} emptyText={`No ${kind}s yet. Add one below.`}>
      {(list) => (
        <div className="scroll"><table>
          <thead><tr><th>Student</th><th>{kind === 'test' ? 'Test' : 'Assignment'}</th><th>{kind === 'test' ? 'Date' : 'Due'}</th><th>Marks</th><th></th></tr></thead>
          <tbody>
            {list.map((it) => (
              <GradeRow key={it.id} item={it} who={who(it.studentId)}
                onSave={(marks) => run(() => http.put(`/activity/${base}/update${kind === 'test' ? 'Test' : 'Assignment'}`, { id: it.id, marks }), 'Marks saved.')}
                onDelete={() => run(() => http.delete(`/activity/${base}/${it.id}`), 'Deleted.')} />
            ))}
          </tbody>
        </table></div>
      )}
    </Async>
  );

  return (
    <>
      <Tabs value={tab} onChange={setTab} tabs={[['assignments', 'Assignments'], ['tests', 'Tests'], ['feedback', 'Student feedback']]} />
      <Notice msg={msg} />
      {tab === 'assignments' && <>{table(asg, 'assignment', 'assignment')}<AddWork kind="assignment" course={course} students={enrolled} run={run} /></>}
      {tab === 'tests' && <>{table(tst, 'test', 'test')}<AddWork kind="test" course={course} students={enrolled} run={run} /></>}
      {tab === 'feedback' && (
        <Async s={fb} emptyText="No feedback has been submitted for you yet.">
          {(list) => <ul className="plain">{list.map((f) => <li key={f.id}><p>{f.feedback}</p><span className="muted">from {who(f.studentId)}</span></li>)}</ul>}
        </Async>
      )}
    </>
  );
}

function AddWork({ kind, course, students, run }) {
  const empty = { name: '', endDate: '', studentNo: 'all' };
  const [f, setF] = useState(empty);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const label = kind === 'test' ? 'Test' : 'Assignment';

  const create = (studentNo) =>
    kind === 'assignment'
      ? http.post('/activity/assignment/addAssignment', { assignmentName: f.name, endDate: f.endDate, courseNo: course.id, studentNo, status: false })
      : http.post('/activity/test/addTest', { testName: f.name, endDate: f.endDate, courseNo: course.id, studentNo, marks: 0 });

  const submit = async (e) => {
    e.preventDefault();
    const targets = f.studentNo === 'all' ? students.map((s) => s.id) : [Number(f.studentNo)];
    const ok = await run(() => Promise.all(targets.map(create)), `${label} added for ${targets.length} student${targets.length === 1 ? '' : 's'}.`);
    if (ok) setF(empty);
  };

  return (
    <form className="panel inline" onSubmit={submit}>
      <h2>Add {label.toLowerCase()}</h2>
      {students.length === 0 && <p className="muted">No students are enrolled in your course yet.</p>}
      <div className="row3">
        <Field label="Title"><input required value={f.name} onChange={set('name')} /></Field>
        <Field label={kind === 'test' ? 'Date' : 'Due date'}><input type="date" required value={f.endDate} onChange={set('endDate')} /></Field>
        <Field label="For">
          <select value={f.studentNo} onChange={set('studentNo')}>
            <option value="all">All enrolled students</option>
            {students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </Field>
      </div>
      <button className="btn" disabled={!students.length}>Add {label.toLowerCase()}</button>
    </form>
  );
}
