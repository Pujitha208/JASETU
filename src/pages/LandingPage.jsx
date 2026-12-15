import {
  Shield,
  Radio,
  MapPin,
  AlertTriangle,
  Activity,
  ChevronRight,
  ArrowRight,
  Zap,
  Eye,
  Bell,
} from 'lucide-react'

/* ── Feature data ───────────────────────────────────────────────── */
const features = [
  {
    icon: Eye,
    title: 'Real-Time Crowd Monitoring',
    description:
      'Live density heatmaps and crowd-flow analytics to detect dangerous build-ups before they become critical.',
    color: 'text-blue-400',
    bg: 'bg-blue-500/10',
    border: 'border-blue-500/20',
  },
  {
    icon: AlertTriangle,
    title: 'Incident Detection & Alerts',
    description:
      'Automated incident detection with instant multi-channel alerts to on-ground responders and command centers.',
    color: 'text-accent-400',
    bg: 'bg-accent-500/10',
    border: 'border-accent-500/20',
  },
  {
    icon: Radio,
    title: 'Coordinated Response',
    description:
      'Unified communication hub connecting police, medical teams, volunteers, and event organizers in one platform.',
    color: 'text-safe-400',
    bg: 'bg-safe-500/10',
    border: 'border-safe-500/20',
  },
  {
    icon: MapPin,
    title: 'Zone-Based Management',
    description:
      'Divide venues into managed zones with individual capacity limits, entry/exit tracking, and resource allocation.',
    color: 'text-purple-400',
    bg: 'bg-purple-500/10',
    border: 'border-purple-500/20',
  },
  {
    icon: Activity,
    title: 'Live Dashboard & Analytics',
    description:
      'Command-center grade dashboards with real-time metrics, historical analysis, and predictive insights.',
    color: 'text-cyan-400',
    bg: 'bg-cyan-500/10',
    border: 'border-cyan-500/20',
  },
  {
    icon: Bell,
    title: 'Public Notifications',
    description:
      'Push crowd advisories, route suggestions, and safety instructions directly to attendees\' mobile devices.',
    color: 'text-rose-400',
    bg: 'bg-rose-500/10',
    border: 'border-rose-500/20',
  },
]

/* ── Stats ──────────────────────────────────────────────────────── */
const stats = [
  { value: '99.9%', label: 'Uptime SLA' },
  { value: '<2s', label: 'Alert Latency' },
  { value: '500K+', label: 'Crowd Capacity' },
  { value: '24/7', label: 'Monitoring' },
]

/* ── How it works ───────────────────────────────────────────────── */
const steps = [
  {
    step: '01',
    title: 'Deploy Sensors & Connect',
    description: 'Set up IoT sensors, cameras, and connect field devices to the JASETU platform.',
  },
  {
    step: '02',
    title: 'Monitor in Real Time',
    description: 'Watch live crowd density, flow patterns, and zone statuses from the command dashboard.',
  },
  {
    step: '03',
    title: 'Detect & Respond',
    description: 'Receive automated alerts on anomalies and coordinate response teams through the unified hub.',
  },
]

/* ── Page Component ─────────────────────────────────────────────── */
export default function LandingPage() {
  return (
    <>
      {/* ░░ HERO ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ */}
      <section className="relative overflow-hidden">
        {/* Background gradient */}
        <div className="absolute inset-0 -z-10">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-accent-500/8 rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-0 w-[400px] h-[400px] bg-primary-500/10 rounded-full blur-3xl" />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-24 lg:pt-28 lg:pb-32">
          <div className="max-w-3xl mx-auto text-center">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-accent-500/10 border border-accent-500/20 rounded-full mb-8">
              <span className="w-2 h-2 bg-accent-400 rounded-full animate-pulse" />
              <span className="text-xs font-medium text-accent-400 tracking-wide uppercase">
                Public Safety Platform
              </span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.1]">
              Protecting Lives at{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-accent-400 to-accent-300">
                Scale
              </span>
            </h1>

            <p className="mt-6 text-lg sm:text-xl text-primary-300 leading-relaxed max-w-2xl mx-auto">
              JASETU is a real-time crowd safety and incident coordination platform built for
              large religious gatherings, festivals, and mass public events — keeping millions safe.
            </p>

            {/* CTA buttons */}
            <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
              <a
                href="#features"
                className="group inline-flex items-center gap-2 px-6 py-3.5 bg-accent-500 hover:bg-accent-400 text-primary-950 font-semibold rounded-xl transition-all hover:shadow-lg hover:shadow-accent-500/25"
              >
                Explore Platform
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </a>
              <a
                href="#how-it-works"
                className="group inline-flex items-center gap-2 px-6 py-3.5 border border-primary-700 hover:border-primary-500 text-primary-200 hover:text-white font-medium rounded-xl transition-all"
              >
                How It Works
                <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </a>
            </div>
          </div>

          {/* Dashboard preview placeholder */}
          <div className="mt-16 max-w-5xl mx-auto">
            <div className="relative rounded-2xl border border-primary-800/60 bg-primary-900/40 backdrop-blur-sm p-1 shadow-2xl shadow-black/40">
              <div className="rounded-xl bg-primary-900/80 p-6 sm:p-8">
                {/* Mock dashboard header */}
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-3 h-3 bg-safe-400 rounded-full animate-pulse" />
                    <span className="text-sm font-medium text-primary-300">Live Command Dashboard</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-primary-500">
                    <Zap className="w-3 h-3" />
                    <span>Real-time</span>
                  </div>
                </div>

                {/* Mock metric cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  {[
                    { label: 'Active Zones', value: '24', trend: 'All Clear', color: 'text-safe-400' },
                    { label: 'Total Crowd', value: '147,382', trend: '+2.1%', color: 'text-blue-400' },
                    { label: 'Active Alerts', value: '3', trend: 'Low Priority', color: 'text-accent-400' },
                    { label: 'Responders', value: '186', trend: 'On Duty', color: 'text-purple-400' },
                  ].map((metric) => (
                    <div
                      key={metric.label}
                      className="bg-primary-800/50 rounded-xl p-4 border border-primary-700/30"
                    >
                      <p className="text-xs text-primary-400 mb-1">{metric.label}</p>
                      <p className="text-xl sm:text-2xl font-bold text-white">{metric.value}</p>
                      <p className={`text-xs mt-1 ${metric.color}`}>{metric.trend}</p>
                    </div>
                  ))}
                </div>

                {/* Mock map area */}
                <div className="mt-4 h-32 sm:h-48 rounded-xl bg-primary-800/30 border border-primary-700/20 flex items-center justify-center">
                  <div className="text-center">
                    <MapPin className="w-8 h-8 text-primary-600 mx-auto mb-2" />
                    <p className="text-sm text-primary-500">Interactive Zone Map</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ░░ STATS BAR ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ */}
      <section className="border-y border-primary-800/50 bg-primary-900/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat) => (
              <div key={stat.label} className="text-center">
                <p className="text-2xl sm:text-3xl font-bold text-white">{stat.value}</p>
                <p className="text-sm text-primary-400 mt-1">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ░░ FEATURES ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ */}
      <section id="features" className="py-20 lg:py-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <span className="inline-block px-3 py-1 text-xs font-medium text-accent-400 bg-accent-500/10 border border-accent-500/20 rounded-full mb-4">
              Core Capabilities
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-white">
              Built for Mission-Critical Safety
            </h2>
            <p className="mt-4 text-primary-300 max-w-2xl mx-auto">
              Every feature is designed with one goal — zero crowd incidents through proactive
              monitoring, rapid detection, and coordinated response.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((feature) => (
              <div
                key={feature.title}
                className={`group relative p-6 rounded-2xl border ${feature.border} ${feature.bg} hover:border-opacity-50 transition-all hover:-translate-y-0.5`}
              >
                <div className={`w-10 h-10 rounded-xl ${feature.bg} flex items-center justify-center mb-4`}>
                  <feature.icon className={`w-5 h-5 ${feature.color}`} />
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">{feature.title}</h3>
                <p className="text-sm text-primary-300 leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ░░ HOW IT WORKS ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ */}
      <section id="how-it-works" className="py-20 lg:py-28 bg-primary-900/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <span className="inline-block px-3 py-1 text-xs font-medium text-accent-400 bg-accent-500/10 border border-accent-500/20 rounded-full mb-4">
              Getting Started
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-white">
              How JASETU Works
            </h2>
            <p className="mt-4 text-primary-300 max-w-2xl mx-auto">
              Deploy in minutes, protect in real time. Three steps to safer events.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            {steps.map((item, idx) => (
              <div key={item.step} className="relative text-center">
                {/* Connector line (hidden on mobile / last item) */}
                {idx < steps.length - 1 && (
                  <div className="hidden md:block absolute top-8 left-[60%] w-[80%] h-px bg-gradient-to-r from-primary-700 to-transparent" />
                )}
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-accent-500/10 border border-accent-500/20 mb-5">
                  <span className="text-xl font-bold text-accent-400">{item.step}</span>
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">{item.title}</h3>
                <p className="text-sm text-primary-300 leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ░░ CTA ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ */}
      <section id="contact" className="py-20 lg:py-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative rounded-3xl overflow-hidden">
            {/* BG gradient */}
            <div className="absolute inset-0 bg-gradient-to-br from-accent-500/20 via-primary-800/50 to-primary-900 -z-10" />
            <div className="absolute inset-0 border border-accent-500/10 rounded-3xl -z-10" />

            <div className="px-6 py-16 sm:px-12 sm:py-20 text-center">
              <Shield className="w-12 h-12 text-accent-400 mx-auto mb-6" />
              <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
                Ready to Safeguard Your Next Event?
              </h2>
              <p className="text-primary-300 max-w-xl mx-auto mb-8">
                Join organizers who trust JASETU to protect their communities.
                Get started with a pilot deployment today.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <a
                  href="/pilgrim"
                  className="group inline-flex items-center gap-2 px-7 py-3.5 bg-accent-500 hover:bg-accent-400 text-primary-950 font-semibold rounded-xl transition-all hover:shadow-lg hover:shadow-accent-500/25"
                >
                  Request a Demo
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </a>
                <a
                  href="/#contact"
                  className="inline-flex items-center gap-2 px-7 py-3.5 border border-primary-600 hover:border-primary-400 text-primary-200 hover:text-white font-medium rounded-xl transition-all"
                >
                  Contact Us
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
      {/* Portal Access Section */}
      <section id="portals" className="py-16 border-t border-slate-800/80 bg-slate-950/60">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              Access JASETU Portals
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              Choose your role to enter the Pilgrim Assistance portal or sign in to Operations.
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 flex flex-col justify-between">
              <div>
                <span className="inline-block rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
                  Public · No Login Required
                </span>
                <h3 className="mt-4 text-lg font-semibold text-white">Pilgrim Portal</h3>
                <p className="mt-2 text-sm text-slate-400">
                  View live safe route advisories, zone crowd density, facilities, and report incidents.
                </p>
              </div>
              <a
                href="/pilgrim"
                className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition-colors"
              >
                Enter Pilgrim Portal
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 flex flex-col justify-between">
              <div>
                <span className="inline-block rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-300">
                  Authorized Admin Only
                </span>
                <h3 className="mt-4 text-lg font-semibold text-white">Admin Portal</h3>
                <p className="mt-2 text-sm text-slate-400">
                  Manage incidents, assign volunteers, monitor crowd analytics, and approve diversions.
                </p>
              </div>
              <a
                href="/admin"
                className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-400 transition-colors"
              >
                Admin Login
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 flex flex-col justify-between">
              <div>
                <span className="inline-block rounded-full bg-sky-500/15 px-3 py-1 text-xs font-semibold text-sky-300">
                  Authorized Volunteer Only
                </span>
                <h3 className="mt-4 text-lg font-semibold text-white">Volunteer Portal</h3>
                <p className="mt-2 text-sm text-slate-400">
                  View assigned incidents, acknowledge dispatch, and update field response status.
                </p>
              </div>
              <a
                href="/volunteer"
                className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-400 transition-colors"
              >
                Volunteer Login
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
