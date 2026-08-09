'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  Sparkles, BarChart3, Brain, Database, Wand2, FileText, Upload,
  ArrowRight, ChevronDown, Menu, X, Sun, Moon, Check,
  Github, Twitter, Linkedin, Mail, MessageSquare, Quote, Rocket
} from 'lucide-react';
import { AreaChart, Area, ResponsiveContainer, Tooltip } from 'recharts';

// Ported from insight-ai-landing.jsx (the artifact). Two things changed on
// the way in:
//   1. The runtime Google Fonts <style>@import is gone -- next/font handles
//      that in app/layout.tsx now, which is faster (self-hosted, no render
//      blocking) and is the correct approach for a real Next.js app.
//   2. The "Get Started" / "Start Analyzing" buttons are real <Link>s to
//      /sign-up instead of inert <button>s.
// Everything else -- the DataFlowCard signature animation, the copy, the
// design tokens -- is unchanged.

const chartData = [
  { name: 'Mon', v: 42 }, { name: 'Tue', v: 58 }, { name: 'Wed', v: 51 },
  { name: 'Thu', v: 74 }, { name: 'Fri', v: 66 }, { name: 'Sat', v: 88 }, { name: 'Sun', v: 97 },
];

const CORR = [
  1, .72, .35, .18, .61, .09,
  .72, 1, .48, .22, .55, .14,
  .35, .48, 1, .63, .27, .41,
  .18, .22, .63, 1, .12, .58,
  .61, .55, .27, .12, 1, .19,
  .09, .14, .41, .58, .19, 1,
];

const FEATURES = [
  { icon: Database, title: 'Automated Data Cleaning', desc: 'Missing values, duplicates, bad types and outliers found and fixed in one click.' },
  { icon: BarChart3, title: 'Instant EDA', desc: 'Full statistical summaries, correlations and distributions the moment you upload.' },
  //{ icon: Brain, title: 'AI-Generated Insights', desc: 'Plain-English narratives on trends, risks and anomalies — no jargon required.' },
  { icon: MessageSquare, title: 'Chat With Your Data', desc: 'Ask questions in natural language and get answers grounded in your dataset.' },
  { icon: Wand2, title: 'ML Recommendations', desc: 'Insight AI suggests the right model for your problem, and explains why.' },
  { icon: FileText, title: 'One-Click Reports', desc: 'Export a polished PDF with charts, stats and recommendations, ready to share.' },
];

const STEPS = [
  { icon: Upload, title: 'Upload', desc: 'Drop in a CSV, Excel file, or a zipped Kaggle dataset.' },
  { icon: Database, title: 'Clean & Explore', desc: 'Issues get flagged and the full statistical picture surfaces automatically.' },
  //{ icon: Brain, title: 'Generate Insights', desc: 'Gemini reads the data and writes a plain-English analysis.' },
  { icon: FileText, title: 'Export', desc: 'Turn the analysis into a report you can share in one click.' },
];

const TESTIMONIALS = [
  { name: 'Sarah Chen', role: 'Data Analyst, fintech startup', quote: 'What used to take a full day of notebook work now takes about four minutes.', initials: 'SC' },
  { name: 'Marcus Webb', role: 'Founder, early-stage SaaS', quote: 'I don\u2019t have a data team. Insight AI is basically my data team.', initials: 'MW' },
  { name: 'Priya Nair', role: 'Product Manager', quote: 'The AI summary is the first thing I read every Monday morning.', initials: 'PN' },
];

const PRICING = [
  { name: 'Free', price: '$0', period: '', desc: 'For trying things out', features: ['3 datasets / month', 'Core EDA & charts', 'Community support'], cta: 'Start free', popular: false },
 // { name: 'Pro', price: '$0', period: ' ', desc: 'For individuals & small teams', features: ['Unlimited datasets', 'AI insights & chat', 'PDF report exports', 'Priority support'], cta: 'Start free trial', popular: true },
  //{ name: 'Enterprise', price: 'Custom', period: '', desc: 'For organizations at scale', features: ['SSO & audit logs', 'Dedicated workspace', 'Custom integrations', 'Dedicated support'], cta: 'Contact sales', popular: false },
];

const FAQS = [
  { q: 'What file formats are supported?', a: 'CSV, Excel (.xlsx) and zipped Kaggle datasets — the structure is detected automatically.' },
  { q: 'Do I need a coding or statistics background?', a: 'No. Every insight is written in plain English and every chart is generated for you.' },
  { q: 'Is my data kept private?', a: 'Yes. Datasets are encrypted at rest and are never used to train models without permission.' },
  { q: 'What AI model powers the insights?', a: 'Insight AI uses Gemini to read your dataset\u2019s statistics and write the narrative analysis.' },
  { q: 'Can I export what Insight AI finds?', a: 'Yes — every analysis can be exported as a PDF report with charts and recommendations included.' },
];

function useInView(threshold = 0.15) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setInView(true);
        obs.unobserve(el);
      }
    }, { threshold });
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);
  return [ref, inView] as const;
}

function Reveal({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  const [ref, inView] = useInView();
  return (
    <div
      ref={ref}
      className={`transition-all duration-700 ease-out ${inView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'} ${className}`}
    >
      {children}
    </div>
  );
}

type FlowCardProps = { isDark: boolean; cardBorder: string; cardBg: string; textMuted: string };

function DataFlowCard({ isDark, cardBorder, cardBg, textMuted }: FlowCardProps) {
  const [cleaned, setCleaned] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setCleaned((c) => !c), 3400);
    return () => clearInterval(id);
  }, []);

  const rows = [
    { id: '#0231', dateRaw: '13/02/2024', dateClean: '2024-02-13', emailRaw: 'J.DOE@ACME.CO', emailClean: 'j.doe@acme.co' },
    { id: '#0232', dateRaw: '2024-02-14', dateClean: '2024-02-14', emailRaw: 'sam@ex.io', emailClean: 'sam@ex.io' },
    { id: '#0233', dateRaw: '—', dateClean: '2024-02-15', emailRaw: 'kim.lee@corp.com', emailClean: 'kim.lee@corp.com' },
  ];

  return (
    <div className={`rounded-2xl border ${cardBorder} ${cardBg} shadow-2xl overflow-hidden`}>
      <div className={`flex items-center justify-between px-5 py-3.5 border-b ${cardBorder}`}>
        <span className="text-sm font-semibold">customers.csv</span>
        <span className={`text-xs font-medium px-2.5 py-1 rounded-full transition-colors duration-500 ${cleaned ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'}`}>
          {cleaned ? 'Cleaned · 3 fixed' : '3 issues detected'}
        </span>
      </div>
      <div className="p-5">
        <table className="w-full text-xs">
          <thead>
            <tr className={textMuted}>
              <th className="text-left font-medium pb-2">ID</th>
              <th className="text-left font-medium pb-2">Signup date</th>
              <th className="text-left font-medium pb-2">Email</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const dateIssue = r.dateRaw !== r.dateClean;
              const emailIssue = r.emailRaw !== r.emailClean;
              return (
                <tr key={r.id} className={`border-t ${cardBorder}`}>
                  <td className="py-2.5 font-mono">{r.id}</td>
                  <td className={`py-2.5 font-mono transition-colors duration-500 ${!cleaned && dateIssue ? 'text-amber-400' : ''}`}>
                    {cleaned ? r.dateClean : r.dateRaw}
                  </td>
                  <td className={`py-2.5 font-mono transition-colors duration-500 ${!cleaned && emailIssue ? 'text-amber-400' : ''}`}>
                    {cleaned ? r.emailClean : r.emailRaw}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className={`mt-4 pt-4 border-t ${cardBorder} flex items-start gap-2`}>
          <Brain className="w-4 h-4 text-purple-400 flex-shrink-0 mt-0.5" />
          <p className={`text-xs leading-relaxed ${textMuted}`}>
            <span className={`font-medium ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>AI insight — </span>
            Revenue from returning customers is up 18% this week, once the date and email fields were normalized.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LandingPage() {
  const [isDark, setIsDark] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);

  const bg = isDark ? 'bg-slate-950' : 'bg-slate-50';
  const text = isDark ? 'text-slate-50' : 'text-slate-900';
  const textMuted = isDark ? 'text-slate-400' : 'text-slate-600';
  const cardBg = isDark ? 'bg-slate-900/60' : 'bg-white';
  const cardBorder = isDark ? 'border-slate-800' : 'border-slate-200';
  const navBg = isDark ? 'bg-slate-950/70' : 'bg-slate-50/70';
  const altSection = isDark ? 'bg-slate-900/40' : 'bg-white';
  const linkHover = isDark ? 'hover:text-white' : 'hover:text-slate-900';

  const navLinks = [
    { href: '#features', label: 'Features' },
    { href: '#how-it-works', label: 'How it works' },
    { href: '#pricing', label: 'Pricing' },
    { href: '#faq', label: 'FAQ' },
  ];

  return (
    <div className={`min-h-screen ${bg} ${text} transition-colors duration-300`}>
      <nav className={`sticky top-0 z-50 backdrop-blur-xl border-b ${navBg} ${cardBorder}`}>
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 via-purple-500 to-blue-500 flex items-center justify-center flex-shrink-0">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <span className="font-display font-bold text-lg">Insight AI</span>
          </div>

          <div className="hidden md:flex items-center gap-8">
            {navLinks.map((l) => (
              <a key={l.href} href={l.href} className={`text-sm font-medium ${textMuted} ${linkHover} transition-colors`}>
                {l.label}
              </a>
            ))}
          </div>

          <div className="hidden md:flex items-center gap-3">
            <button
              onClick={() => setIsDark(!isDark)}
              aria-label="Toggle theme"
              className={`p-2 rounded-lg border ${cardBorder} ${textMuted} hover:opacity-80 transition-opacity`}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <Link href="/sign-up" className="px-4 py-2 rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 text-white text-sm font-semibold hover:opacity-90 transition-opacity shadow-lg shadow-indigo-500/20">
              Get Started
            </Link>
          </div>

          <button className="md:hidden" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle menu">
            {menuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {menuOpen && (
          <div className={`md:hidden px-6 pb-6 flex flex-col gap-4 border-t ${cardBorder}`}>
            {navLinks.map((l) => (
              <a key={l.href} href={l.href} onClick={() => setMenuOpen(false)} className={`text-sm font-medium ${textMuted} pt-4`}>
                {l.label}
              </a>
            ))}
            <button onClick={() => setIsDark(!isDark)} className={`flex items-center gap-2 text-sm font-medium ${textMuted}`}>
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              {isDark ? 'Light mode' : 'Dark mode'}
            </button>
            <Link href="/sign-up" className="w-full text-center px-4 py-2.5 rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 text-white text-sm font-semibold">
              Get Started
            </Link>
          </div>
        )}
      </nav>

      <section className="max-w-7xl mx-auto px-6 pt-20 pb-24 grid lg:grid-cols-2 gap-16 items-center">
        <div>
          <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border ${cardBorder} ${cardBg} text-xs font-medium mb-6`}>
            <Sparkles className="w-3.5 h-3.5 text-purple-400" />
            <span className={textMuted}>Powered by Claude</span>
          </div>
          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight tracking-tight mb-6">
            Turn raw data into
            <span className={`block ${isDark ? 'text-indigo-400' : 'text-indigo-600'}`}>decisions in minutes.</span>
          </h1>
          <p className={`text-lg ${textMuted} mb-8 max-w-xl leading-relaxed`}>
            Upload any dataset and let Insight AI clean it, analyze it, visualize it, and explain what it means — like having a senior data scientist on call.
          </p>
          <div className="flex flex-wrap gap-4">
            <Link href="/dashboard" className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 text-white font-semibold hover:opacity-90 transition-opacity shadow-lg shadow-indigo-500/20">
              Dashboard
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a href="#demo" className={`inline-flex items-center gap-2 px-6 py-3 rounded-lg border ${cardBorder} font-semibold ${linkHover} transition-colors`}>
              See it in action
            </a>
          </div>
          <div className={`flex items-center gap-6 mt-10 text-sm ${textMuted}`}>
            <span className="flex items-center gap-1.5"><Check className="w-4 h-4 text-emerald-400" /> No credit card</span>
            <span className="flex items-center gap-1.5"><Check className="w-4 h-4 text-emerald-400" /> Free tier forever</span>
          </div>
        </div>

        <Reveal>
          <DataFlowCard isDark={isDark} cardBorder={cardBorder} cardBg={cardBg} textMuted={textMuted} />
        </Reveal>
      </section>

      <section id="features" className={`${altSection} border-y ${cardBorder} py-24`}>
        <div className="max-w-7xl mx-auto px-6">
          <Reveal className="max-w-2xl mb-14">
            <span className="text-sm font-semibold text-indigo-400 uppercase tracking-wide">Features</span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold mt-3 mb-4">Everything a data scientist does, automated.</h2>
            <p className={`${textMuted} text-lg`}>From messy spreadsheet to polished analysis, without writing a line of code.</p>
          </Reveal>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((f) => (
              <div key={f.title} className={`h-full p-6 rounded-2xl border ${cardBorder} ${cardBg} hover:border-indigo-500/50 hover:-translate-y-1 transition-all duration-300`}>
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 flex items-center justify-center mb-4">
                  <f.icon className="w-5 h-5 text-indigo-400" />
                </div>
                <h3 className="font-semibold text-lg mb-2">{f.title}</h3>
                <p className={`${textMuted} text-sm leading-relaxed`}>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="demo" className="py-24">
        <div className="max-w-7xl mx-auto px-6">
          <Reveal className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-sm font-semibold text-indigo-400 uppercase tracking-wide">Product preview</span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold mt-3 mb-4">See Insight AI in action.</h2>
            <p className={`${textMuted} text-lg`}>A live look at the dashboard your dataset lands in.</p>
          </Reveal>
          <Reveal>
            <div className={`rounded-2xl border ${cardBorder} ${cardBg} shadow-2xl overflow-hidden`}>
              <div className={`flex items-center gap-1.5 px-4 py-3 border-b ${cardBorder}`}>
                <span className="w-2.5 h-2.5 rounded-full bg-red-400/70" />
                <span className="w-2.5 h-2.5 rounded-full bg-yellow-400/70" />
                <span className="w-2.5 h-2.5 rounded-full bg-green-400/70" />
                <span className={`ml-3 text-xs ${textMuted}`}>insight-ai.app/eda</span>
              </div>
              <div className="p-6 grid md:grid-cols-3 gap-6">
                <div className="md:col-span-2 space-y-4">
                  <div className={`p-4 rounded-xl border ${cardBorder}`}>
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm font-semibold">Revenue trend</span>
                      <span className="text-xs px-2 py-1 rounded-full bg-emerald-500/10 text-emerald-400 font-medium">+18.2%</span>
                    </div>
                    <div className="h-24">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={chartData}>
                          <defs>
                            <linearGradient id="heroGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#818cf8" stopOpacity={0.5} />
                              <stop offset="100%" stopColor="#818cf8" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <Tooltip contentStyle={{ background: isDark ? '#0f172a' : '#fff', border: 'none', borderRadius: 8, fontSize: 12 }} />
                          <Area type="monotone" dataKey="v" stroke="#818cf8" strokeWidth={2} fill="url(#heroGrad)" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                  <div className={`p-4 rounded-xl border ${cardBorder}`}>
                    <div className="text-sm font-semibold mb-3">Correlation matrix</div>
                    <div className="grid grid-cols-6 gap-1">
                      {CORR.map((v, i) => (
                        <div key={i} className="aspect-square rounded" style={{ backgroundColor: `rgba(129, 140, 248, ${v})` }} />
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    {['Rows', 'Columns', 'Missing'].map((label, i) => (
                      <div key={label} className={`p-3 rounded-xl border ${cardBorder} text-center`}>
                        <div className="text-lg font-bold font-display">{['12,480', '24', '0.3%'][i]}</div>
                        <div className={`text-xs ${textMuted}`}>{label}</div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className={`p-4 rounded-xl border ${cardBorder} ${isDark ? 'bg-slate-950/50' : 'bg-slate-50'}`}>
                  <div className="flex items-center gap-2 mb-3">
                    <Brain className="w-4 h-4 text-purple-400" />
                    <span className="text-sm font-semibold">AI Insight</span>
                  </div>
                  <p className={`text-xs leading-relaxed ${textMuted}`}>
                    Revenue is up 18% week over week, driven mostly by returning customers. Two columns are 92% correlated — consider dropping one before modeling.
                  </p>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <section id="how-it-works" className={`${altSection} border-y ${cardBorder} py-24`}>
        <div className="max-w-7xl mx-auto px-6">
          <Reveal className="text-center max-w-2xl mx-auto mb-16">
            <span className="text-sm font-semibold text-indigo-400 uppercase tracking-wide">How it works</span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold mt-3">From upload to insight, in four steps.</h2>
          </Reveal>
          <div className="grid md:grid-cols-4 gap-8">
            {STEPS.map((s, i) => (
              <div key={s.title} className="text-center">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center mb-4 shadow-lg shadow-indigo-500/30">
                  <s.icon className="w-6 h-6 text-white" />
                </div>
                <div className={`text-xs font-bold ${textMuted} mb-1`}>STEP {i + 1}</div>
                <h3 className="font-semibold text-lg mb-2">{s.title}</h3>
                <p className={`text-sm ${textMuted} leading-relaxed`}>{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-24">
        <div className="max-w-7xl mx-auto px-6">
          <Reveal className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-sm font-semibold text-indigo-400 uppercase tracking-wide">Testimonials</span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold mt-3">Loved by data-driven teams.</h2>
          </Reveal>
          <div className="grid md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t) => (
              <div key={t.name} className={`h-full p-6 rounded-2xl border ${cardBorder} ${cardBg}`}>
                <Quote className="w-6 h-6 text-indigo-400 mb-4" />
                <p className="text-sm leading-relaxed mb-6">{t.quote}</p>
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                    {t.initials}
                  </div>
                  <div>
                    <div className="text-sm font-semibold">{t.name}</div>
                    <div className={`text-xs ${textMuted}`}>{t.role}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="pricing" className={`${altSection} border-y ${cardBorder} py-24`}>
        <div className="max-w-7xl mx-auto px-6">
          <Reveal className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-sm font-semibold text-indigo-400 uppercase tracking-wide">Pricing</span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold mt-3">Simple, transparent pricing.</h2>
          </Reveal>
          <div className="grid md:grid-cols-3 gap-6 items-start">
            {PRICING.map((p) => (
              <div key={p.name} className={`p-8 rounded-2xl border ${p.popular ? 'border-indigo-500 shadow-2xl shadow-indigo-500/20' : cardBorder} ${cardBg} relative`}>
                {p.popular && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 text-white text-xs font-semibold">
                    Most popular
                  </span>
                )}
                <h3 className="font-display font-bold text-xl mb-1">{p.name}</h3>
                <p className={`text-sm ${textMuted} mb-4`}>{p.desc}</p>
                <div className="mb-6">
                  <span className="text-4xl font-bold font-display">{p.price}</span>
                  <span className={textMuted}>{p.period}</span>
                </div>
                <ul className="space-y-3 mb-8">
                  {p.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2 text-sm">
                      <Check className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  href="/sign-up"
                  className={`block text-center w-full py-2.5 rounded-lg font-semibold text-sm transition-opacity hover:opacity-90 ${p.popular ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white' : `border ${cardBorder}`}`}
                >
                  {p.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="faq" className="py-24">
        <div className="max-w-3xl mx-auto px-6">
          <Reveal className="text-center mb-14">
            <span className="text-sm font-semibold text-indigo-400 uppercase tracking-wide">FAQ</span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold mt-3">Questions, answered.</h2>
          </Reveal>
          <div className="space-y-3">
            {FAQS.map((f, i) => (
              <div key={f.q} className={`rounded-xl border ${cardBorder} ${cardBg} overflow-hidden`}>
                <button onClick={() => setOpenFaq(openFaq === i ? -1 : i)} className="w-full flex items-center justify-between px-5 py-4 text-left">
                  <span className="font-medium text-sm sm:text-base">{f.q}</span>
                  <ChevronDown className={`w-4 h-4 flex-shrink-0 transition-transform duration-300 ${openFaq === i ? 'rotate-180' : ''} ${textMuted}`} />
                </button>
                {openFaq === i && (
                  <div className={`px-5 pb-4 text-sm ${textMuted} leading-relaxed`}>{f.a}</div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className={`border-t ${cardBorder}`}>
        <div className="max-w-7xl mx-auto px-6 py-20 text-center">
          <Reveal>
            <Rocket className="w-9 h-9 mx-auto text-indigo-400 mb-5" />
            <h2 className="font-display text-3xl sm:text-4xl font-bold mb-4">Ready to understand your data?</h2>
            <p className={`${textMuted} text-lg mb-8 max-w-xl mx-auto`}>Join teams who stopped waiting days for a data analysis and started getting it in minutes.</p>
            <Link href="/sign-up" className="inline-flex items-center gap-2 px-7 py-3.5 rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 text-white font-semibold hover:opacity-90 transition-opacity shadow-lg shadow-indigo-500/20">
              Start Analyzing — Free
              <ArrowRight className="w-4 h-4" />
            </Link>
          </Reveal>
        </div>
      </section>

      <footer className={`border-t ${cardBorder} ${altSection}`}>
        <div className="max-w-7xl mx-auto px-6 py-14 grid sm:grid-cols-2 lg:grid-cols-5 gap-10">
          <div className="lg:col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 via-purple-500 to-blue-500 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <span className="font-display font-bold text-lg">Insight AI</span>
            </div>
            <p className={`text-sm ${textMuted} mb-5 max-w-xs`}>Your personal AI data scientist. Upload a dataset, get a full analysis back.</p>
            <div className="flex gap-3">
              {[Github, Twitter, Linkedin, Mail].map((Icon, i) => (
                <a key={i} href="#" className={`w-9 h-9 rounded-lg border ${cardBorder} flex items-center justify-center ${textMuted} ${linkHover} transition-colors`}>
                  <Icon className="w-4 h-4" />
                </a>
              ))}
            </div>
          </div>
          {[
            { title: 'Product', links: ['Features', 'Pricing', 'Changelog'] },
            { title: 'Company', links: ['About', 'Blog', 'Careers'] },
            { title: 'Resources', links: ['Docs', 'API', 'Support'] },
            { title: 'Legal', links: ['Privacy', 'Terms'] },
          ].map((col) => (
            <div key={col.title}>
              <div className="text-sm font-semibold mb-4">{col.title}</div>
              <ul className="space-y-3">
                {col.links.map((l) => (
                  <li key={l}>
                    <a href="#" className={`text-sm ${textMuted} ${linkHover} transition-colors`}>{l}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className={`border-t ${cardBorder}`}>
          <div className={`max-w-7xl mx-auto px-6 py-6 text-xs ${textMuted} flex flex-col sm:flex-row items-center justify-between gap-3`}>
            <span>© 2026 Insight AI. All rights reserved.</span>
            <span>Built with Claude.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
