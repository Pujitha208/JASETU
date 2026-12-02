import { Shield } from 'lucide-react'

const COPYRIGHT_YEAR = new Date().getFullYear()

export default function Footer() {
  return (
    <footer className="bg-primary-950 border-t border-primary-800/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-8 h-8 bg-accent-500 rounded-lg flex items-center justify-center">
                <Shield className="w-4 h-4 text-primary-950" strokeWidth={2.5} />
              </div>
              <span className="text-lg font-bold tracking-tight text-white">JASETU</span>
            </div>
            <p className="text-sm text-primary-400 max-w-sm leading-relaxed">
              Real-time crowd safety monitoring and incident coordination platform
              designed for large religious gatherings and public events.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-sm font-semibold text-white mb-4">Platform</h4>
            <ul className="space-y-2.5">
              <li><a href="/#features" className="text-sm text-primary-400 hover:text-accent-400 transition-colors">Features</a></li>
              <li><a href="/#how-it-works" className="text-sm text-primary-400 hover:text-accent-400 transition-colors">How It Works</a></li>
              <li><a href="/pilgrim" className="text-sm text-primary-400 hover:text-accent-400 transition-colors">Pilgrim Assistance</a></li>
              <li><a href="/login" className="text-sm text-primary-400 hover:text-accent-400 transition-colors">Sign In</a></li>
            </ul>
          </div>

          {/* Support */}
          <div>
            <h4 className="text-sm font-semibold text-white mb-4">Support</h4>
            <ul className="space-y-2.5">
              <li><a href="/#contact" className="text-sm text-primary-400 hover:text-accent-400 transition-colors">Contact section</a></li>
              <li><a href="/pilgrim" className="text-sm text-primary-400 hover:text-accent-400 transition-colors">Prototype Help</a></li>
              <li><span className="text-sm text-primary-400">Privacy (prototype)</span></li>
              <li><span className="text-sm text-primary-400">Terms (prototype)</span></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-primary-800/30 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-primary-500">
            &copy; {COPYRIGHT_YEAR} JASETU. All rights reserved.
          </p>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 bg-safe-400 rounded-full animate-pulse" />
            <span className="text-xs text-primary-400">System Operational</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
