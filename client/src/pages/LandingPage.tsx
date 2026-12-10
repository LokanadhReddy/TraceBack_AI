import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Search,
  ShieldCheck,
  BellRing,
  Sparkles,
  MapPin,
  Clock,
  CheckCircle2,
  ArrowRight,
  ChevronDown,
  Camera,
  BrainCircuit,
  Lock,
  Handshake,
} from 'lucide-react';
import { TraceBackLogo } from '../components/Logo';

const FAQS = [
  {
    q: 'How does TraceBack AI match lost and found items?',
    a: 'Our Matching Agent evaluates 5 dimensions: Visual Attributes (35%), Semantic Description Similarity (30%), Location Zone Proximity (15%), Time Compatibility (10%), and Category Alignment (10%).',
  },
  {
    q: 'Does a high AI match score automatically prove ownership?',
    a: 'No. A high score only flags a potential match. TraceBack AI always requires dynamic ownership verification questions and human confirmation before item handover.',
  },
  {
    q: 'How is private finder information protected?',
    a: 'Private verification notes (like serial suffixes, hidden marks, or bag contents) are stored in a restricted backend collection and are never exposed in public listings or to claimants.',
  },
  {
    q: 'Where should items be handed over safely?',
    a: 'TraceBack AI recommends authorized, CCTV-monitored locations such as Campus Security Lost & Found desks, Student Union reception counters, or police safe-exchange zones.',
  },
];

export function LandingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div id="home" className="min-h-screen bg-[#060918] text-slate-100 overflow-x-hidden">
      {/* Navigation */}
      <header className="sticky top-0 z-40 border-b border-purple-500/15 bg-[#060918]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <Link to="/" aria-label="TraceBack AI Home">
            <TraceBackLogo />
          </Link>
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
            <a href="#home" className="hover:text-cyan-300 transition-colors">Home</a>
            <a href="#how-it-works" className="hover:text-cyan-300 transition-colors">How It Works</a>
            <a href="#features" className="hover:text-cyan-300 transition-colors">Features</a>
            <a href="#about" className="hover:text-cyan-300 transition-colors">About</a>
          </nav>
          <div className="flex items-center gap-3">
            <Link
              to="/auth"
              className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-200 hover:bg-white/5 transition-colors"
            >
              Sign In
            </Link>
            <Link
              to="/auth?mode=register"
              className="rounded-lg bg-gradient-to-r from-purple-600 to-cyan-500 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-purple-500/25 hover:opacity-95 transition-opacity"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative mx-auto max-w-7xl px-4 pt-16 pb-20 sm:px-6 lg:px-8 lg:pt-24">
        <div className="pointer-events-none absolute -top-24 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-purple-600/15 blur-3xl" />
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-cyan-400/25 bg-cyan-400/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-cyan-300">
              <Sparkles className="h-3.5 w-3.5" /> Agentic AI Lost &amp; Found Detective
            </div>
            <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl leading-[1.1]">
              Lost Something?{' '}
              <span className="bg-gradient-to-r from-purple-400 via-fuchsia-300 to-cyan-400 bg-clip-text text-transparent">
                We&apos;ll Help You Find It.
              </span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-slate-300 leading-relaxed">
              Meet TraceBack AI — an intelligent Lost &amp; Found detective that uses artificial
              intelligence to reconnect lost belongings with their rightful owners.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                to="/dashboard/report-lost"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 px-6 py-3.5 text-sm font-semibold text-white tb-glow-purple hover:from-purple-500 hover:to-indigo-500 transition-all"
              >
                Report Lost Item <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/dashboard/report-found"
                className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/40 bg-cyan-500/10 px-6 py-3.5 text-sm font-semibold text-cyan-200 hover:bg-cyan-500/20 transition-all"
              >
                Report Found Item
              </Link>
            </div>
          </motion.div>

          {/* Animated AI Matching Visualization */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="tb-card rounded-2xl p-6 relative overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-300">
                <BrainCircuit className="h-4 w-4" /> Live TraceBack Detective Engine
              </div>
              <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                91% Very Strong Match
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-purple-500/25 bg-[#060918]/80 p-4">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-purple-300">
                  Lost Report #L-402
                </span>
                <p className="mt-1 font-semibold text-white">Sony Black Wireless Headphones</p>
                <p className="mt-1.5 text-xs text-slate-400">
                  &ldquo;Black wireless headphones with a red mark on the charging case.&rdquo;
                </p>
                <div className="mt-3 flex items-center gap-3 text-[11px] text-slate-400">
                  <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3 text-purple-400" /> Central Library</span>
                  <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3 text-purple-400" /> 14:30</span>
                </div>
              </div>

              <div className="rounded-xl border border-cyan-500/25 bg-[#060918]/80 p-4">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
                  Found Report #F-819
                </span>
                <p className="mt-1 font-semibold text-white">Dark Bluetooth Headset</p>
                <p className="mt-1.5 text-xs text-slate-400">
                  &ldquo;Found a dark Bluetooth headset with a small red spot on its case.&rdquo;
                </p>
                <div className="mt-3 flex items-center gap-3 text-[11px] text-slate-400">
                  <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3 text-cyan-400" /> Reading Room</span>
                  <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3 text-cyan-400" /> 16:00</span>
                </div>
              </div>
            </div>

            {/* Animated connection bar */}
            <div className="my-4 flex items-center gap-3">
              <div className="h-1 flex-1 overflow-hidden rounded-full bg-slate-800">
                <motion.div
                  className="h-full bg-gradient-to-r from-purple-500 to-cyan-400"
                  initial={{ width: '15%' }}
                  animate={{ width: '91%' }}
                  transition={{ duration: 1.8, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' }}
                />
              </div>
              <span className="text-xs font-mono text-cyan-300">5-Dim Fusion</span>
            </div>

            <div className="grid grid-cols-5 gap-2 text-center text-[11px]">
              {[
                ['Image', '90%'],
                ['Semantic', '92%'],
                ['Location', '92%'],
                ['Time', '100%'],
                ['Category', '100%'],
              ].map(([label, val]) => (
                <div key={label} className="rounded-lg bg-white/5 py-2">
                  <div className="text-slate-400">{label}</div>
                  <div className="font-semibold text-white">{val}</div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* 1. How TraceBack Works */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-3xl font-bold text-white">How TraceBack Works</h2>
          <p className="mt-3 text-slate-400">
            An autonomous 5-agent detective pipeline from report submission to verified handover.
          </p>
        </div>
        <div className="mt-12 grid gap-6 md:grid-cols-4">
          {[
            { icon: Camera, title: '1. Report & Analyze', desc: 'Upload a photo and description. Gemini extracts structured visual attributes.' },
            { icon: Search, title: '2. Hybrid Matching', desc: 'Matching Agent scores image, semantic text, location, time, and category.' },
            { icon: ShieldCheck, title: '3. Verify Ownership', desc: 'Dynamic questions test private details without ever leaking secrets.' },
            { icon: Handshake, title: '4. Safe Recovery', desc: 'Dual human confirmation at monitored Lost & Found handover desks.' },
          ].map((step) => (
            <div key={step.title} className="tb-card rounded-2xl p-6">
              <div className="mb-4 inline-flex rounded-xl bg-purple-500/15 p-3 text-purple-300">
                <step.icon className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-semibold text-white">{step.title}</h3>
              <p className="mt-2 text-sm text-slate-400 leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 2, 3, 4, 5: Core Features Grid */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="tb-card rounded-2xl p-7">
            <BrainCircuit className="h-7 w-7 text-purple-400 mb-3" />
            <h3 className="text-xl font-bold text-white">AI-Powered Image &amp; Semantic Matching</h3>
            <p className="mt-2 text-sm text-slate-300 leading-relaxed">
              Extracts color, brand, shape, patterns, and distinctive marks into structured JSON,
              paired with semantic text understanding that links paraphrases like &ldquo;wireless headphones&rdquo;
              and &ldquo;bluetooth headset&rdquo;.
            </p>
          </div>
          <div className="tb-card rounded-2xl p-7">
            <Lock className="h-7 w-7 text-cyan-400 mb-3" />
            <h3 className="text-xl font-bold text-white">Intelligent Ownership Verification</h3>
            <p className="mt-2 text-sm text-slate-300 leading-relaxed">
              Generates dynamic item-specific questions from protected finder notes. Inconsistent or
              vague answers are flagged for manual review — AI scores never auto-grant ownership.
            </p>
          </div>
          <div className="tb-card rounded-2xl p-7">
            <BellRing className="h-7 w-7 text-purple-400 mb-3" />
            <h3 className="text-xl font-bold text-white">Smart Deduplicated Notifications</h3>
            <p className="mt-2 text-sm text-slate-300 leading-relaxed">
              Real-time alerts for potential matches, verification requests, and recovery updates
              with built-in duplicate prevention so users never get spammed.
            </p>
          </div>
          <div className="tb-card rounded-2xl p-7">
            <CheckCircle2 className="h-7 w-7 text-cyan-400 mb-3" />
            <h3 className="text-xl font-bold text-white">Safe Recovery &amp; Handover</h3>
            <p className="mt-2 text-sm text-slate-300 leading-relaxed">
              Server-validated 8-stage recovery state machine with authorized campus/public handover
              suggestions and mandatory dual human confirmation.
            </p>
          </div>
        </div>
      </section>

      {/* 6. Platform Statistics */}
      <section id="about" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="tb-card rounded-2xl p-8 grid gap-8 sm:grid-cols-4 text-center">
          {[
            ['5 Dimensions', 'Weighted Hybrid Scoring'],
            ['5 Agents', 'Autonomous Detective Flow'],
            ['8 Stages', 'Validated Recovery Lifecycle'],
            ['100% Private', 'Protected Finder Secrets'],
          ].map(([stat, label]) => (
            <div key={stat}>
              <div className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">
                {stat}
              </div>
              <div className="mt-1 text-xs uppercase tracking-wider text-slate-400">{label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* 7. FAQ */}
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <h2 className="text-center text-3xl font-bold text-white mb-8">Frequently Asked Questions</h2>
        <div className="space-y-3">
          {FAQS.map((item, idx) => (
            <div key={item.q} className="tb-card rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-semibold text-white"
              >
                {item.q}
                <ChevronDown
                  className={`h-4 w-4 text-slate-400 transition-transform ${openFaq === idx ? 'rotate-180' : ''}`}
                />
              </button>
              {openFaq === idx && (
                <div className="px-5 pb-4 text-sm text-slate-300 leading-relaxed">{item.a}</div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* 8. Footer */}
      <footer className="border-t border-white/10 py-10 text-center text-sm text-slate-400">
        <div className="mx-auto max-w-7xl px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <TraceBackLogo size={28} />
          <p>TraceBack AI — Lost Today. Found Tomorrow. Built for PROMPTWARS × NIAT_KKH.</p>
        </div>
      </footer>
    </div>
  );
}
