import { Link } from 'react-router-dom';
import { Columns3, BarChart3, BellRing, FileText, ShieldCheck, Search } from 'lucide-react';
import Logo from '../components/Logo';
import { useAuth } from '../context/AuthContext';
import { STATUSES, STATUS_STYLES } from '../utils/constants';

const FEATURES = [
  { icon: Columns3, title: 'Kanban board', text: 'Drag applications from Applied to Interview to Offer and see your whole search at a glance.' },
  { icon: BarChart3, title: 'Real analytics', text: 'Response rate, interview conversion and a weekly goal show what is working.' },
  { icon: BellRing, title: 'Never miss a date', text: 'Upcoming interviews and follow-up reminders sit right on your dashboard.' },
  { icon: Search, title: 'Search & filter', text: 'Find any application by company, role, status or priority in a second.' },
  { icon: FileText, title: 'Documents per job', text: 'Link the exact CV and cover letter version you sent to each company.' },
  { icon: ShieldCheck, title: 'Private by design', text: 'Your own account with hashed passwords. Only you can see your applications.' },
];

// Static preview cards for the hero illustration
const PREVIEW = {
  Wishlist: ['Product Design Intern'],
  Applied: ['Backend Developer', 'Data Analyst'],
  Interview: ['Frontend Intern'],
  Offer: ['Developer Intern'],
};

export default function Landing() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo />
        <nav className="flex items-center gap-2">
          {user ? (
            <Link to="/dashboard" className="btn-primary">Go to dashboard</Link>
          ) : (
            <>
              <Link to="/login" className="btn-ghost px-3">Log in</Link>
              <Link to="/register" className="btn-primary">Sign up free</Link>
            </>
          )}
        </nav>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-4 pt-12 pb-16 text-center sm:px-6 sm:pt-20">
          <p className="mb-4 inline-block rounded-full bg-ink/10 px-3 py-1 text-xs font-semibold text-ink">
            Built for students, graduates and career changers
          </p>
          <h1 className="mx-auto max-w-3xl text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Every job application, organised on one board.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-slate-600">
            Stop losing track of spreadsheets and emails. Add each application, move it through the stages
            and see your progress in numbers.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to={user ? '/dashboard' : '/register'} className="btn-primary px-6 py-3 text-base">
              Start tracking
            </Link>
            {!user && (
              <Link to="/login" className="btn-secondary px-6 py-3 text-base">I already have an account</Link>
            )}
          </div>

          {/* Board preview */}
          <div className="card mx-auto mt-14 max-w-4xl overflow-hidden p-4 text-left" aria-hidden="true">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {Object.entries(PREVIEW).map(([status, jobs]) => (
                <div key={status} className="rounded-lg bg-slate-50 p-2">
                  <div className="mb-2 flex items-center gap-2 px-1 text-xs font-semibold text-slate-600">
                    <span className={`h-2 w-2 rounded-full ${STATUS_STYLES[status].dot}`} />
                    {status}
                  </div>
                  {jobs.map((j) => (
                    <div key={j} className="mb-2 rounded-md border border-line bg-white p-2 shadow-sm">
                      <div className="h-2 w-3/4 rounded bg-slate-200" />
                      <p className="mt-2 text-xs font-medium text-slate-700">{j}</p>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-line bg-white py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <h2 className="text-center text-2xl font-bold text-slate-900">Everything a job search needs</h2>
            <p className="mt-2 text-center text-slate-600">
              Five stages: {STATUSES.join(' → ')}.
            </p>
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(({ icon: Icon, title, text }) => (
                <div key={title} className="rounded-xl border border-line p-5">
                  <Icon className="text-ink" size={22} aria-hidden="true" />
                  <h3 className="mt-3 font-semibold text-slate-900">{title}</h3>
                  <p className="mt-1 text-sm text-slate-600">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="py-8 text-center text-sm text-slate-500">
        JobTrack · Web Programming project by Omadillo Nurmatov &amp; Mohammed Emara
      </footer>
    </div>
  );
}
