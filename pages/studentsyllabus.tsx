import type { GetServerSideProps } from "next";
import { Fragment, useState } from "react";
import { DETAILS } from "@/lib/syllabus-bct";
import { Layout } from "@/components/Layout";
import { guardPage, publicUser } from "@/lib/auth";
import { SOURCES, SYLLABUS, type Subject } from "@/lib/syllabus";
import type { PublicUser } from "@/lib/types";

export const getServerSideProps: GetServerSideProps<{ user: PublicUser }> = async (ctx) => {
  const g = await guardPage(ctx, "student");
  if ("redirect" in g && g.redirect) return { redirect: g.redirect };
  if (!("user" in g) || !g.user) return { redirect: { destination: "/", permanent: false } };
  return { props: { user: publicUser(g.user) } };
};

function SubjectTable({ subjects }: { subjects: Subject[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const [frame, setFrame] = useState(false);

  return (
    <div className="tbl-wrap">
      <table className="tbl">
        <thead>
          <tr><th>Code</th><th>Subject</th><th>Credits</th><th>L-T-P</th><th>Marks</th><th /></tr>
        </thead>
        <tbody>
          {subjects.map((s) => {
            const d = DETAILS[s.code];
            const isOpen = open === s.code;
            return (
              <Fragment key={s.code}>
                <tr>
                  <td className="num">{s.code}</td>
                  <td>{s.title}</td>
                  <td>{s.credits}</td>
                  <td className="num">{s.hours}</td>
                  <td>{s.marks}</td>
                  <td>
                    <button className="btn ghost small" onClick={() => { setOpen(isOpen ? null : s.code); setFrame(false); }}>
                      {isOpen ? "Close" : "Syllabus"}
                    </button>
                  </td>
                </tr>
                {isOpen && (
                  <tr>
                    <td colSpan={6}>
                      {d ? (
                        <>
                          <p>{d.objective}</p>
                          <ol className="chap">
                            {d.chapters.map(([title, hours, topics]) => (
                              <li key={title}>
                                <b>{title}</b> <span className="meta">({hours} hours)</span>
                                <div className="meta">{topics}</div>
                              </li>
                            ))}
                          </ol>
                          {d.labs && (<><h3>Practical</h3><ol className="chap">{d.labs.map((l) => <li key={l}>{l}</li>)}</ol></>)}
                          {d.refs && (<><h3>References</h3><ul className="chap">{d.refs.map((r) => <li key={r}>{r}</li>)}</ul></>)}
                        </>
                      ) : (
                        <p className="empty">The chapter list for this subject is being added. The full PDF is below.</p>
                      )}
                      {s.pdf && (
                        <div className="actions" style={{ margin: "12px 0" }}>
                          <button className="btn small" onClick={() => setFrame(!frame)}>{frame ? "Hide PDF" : "View PDF here"}</button>
                          <a className="btn ghost small" href={s.pdf} target="_blank" rel="noreferrer">Open in new tab</a>
                        </div>
                      )}
                      {frame && s.pdf && <iframe className="pdf-frame" src={s.pdf} title={s.title} />}
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
      <p className="meta" style={{ marginTop: 8 }}>
        Total credits: <b>{subjects.reduce((sum, s) => sum + s.credits, 0)}</b>
      </p>
    </div>
  );
}

export default function StudentSyllabus({ user }: { user: PublicUser }) {
  const all = SYLLABUS[user.department];
  const current = user.semester ?? 1;
  const [sem, setSem] = useState(current); // 0 means all semesters

  return (
    <Layout user={user}>
      <div className="page-head">
        <div>
          <h1>Syllabus</h1>
          <p>{user.department} · you are in Semester {current}. Click a subject to open its chapter-wise syllabus.</p>
        </div>
        {all && (
          <div className="field" style={{ margin: 0 }}>
            <label htmlFor="sem">Show</label>
            <select id="sem" className="input" value={sem} onChange={(e) => setSem(Number(e.target.value))}>
              <option value={0}>All semesters</option>
              {all.map((_, i) => (
                <option key={i} value={i + 1}>Semester {i + 1}{i + 1 === current ? " (current)" : ""}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {!all ? (
        <p className="empty">The syllabus for {user.department} hasn't been added yet.</p>
      ) : (
        (sem === 0 ? all.map((s, i) => [i + 1, s] as const) : [[sem, all[sem - 1]] as const]).map(([n, subjects]) => (
          <section className="panel" key={n}>
            <h2>Semester {n}</h2>
            <SubjectTable subjects={subjects} />
          </section>
        ))
      )}

      <p className="meta">
        <a href={SOURCES[user.department]} target="_blank" rel="noreferrer">All syllabus PDFs on the IOE website</a>
      </p>
    </Layout>
  );
}