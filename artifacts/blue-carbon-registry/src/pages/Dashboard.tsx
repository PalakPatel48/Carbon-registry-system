import { useGetDashboardStats } from "@workspace/api-client-react";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip as RechartsTooltip, 
  ResponsiveContainer,
  Cell
} from "recharts";
import { Leaf, Users, CheckCircle, AlertTriangle, Activity, Database } from "lucide-react";
import { motion } from "framer-motion";

export function Dashboard() {
  const { data: stats, isLoading, error } = useGetDashboardStats();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-10 w-48 bg-slate-200 rounded-lg animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1,2,3,4].map(i => <div key={i} className="h-32 bg-white rounded-2xl animate-pulse shadow-sm" />)}
        </div>
        <div className="h-96 bg-white rounded-2xl animate-pulse shadow-sm" />
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="p-8 bg-rose-50 text-rose-600 rounded-2xl border border-rose-200">
        Failed to load dashboard statistics. Backend might be unavailable.
      </div>
    );
  }

  const statCards = [
    { title: "Total Projects", value: stats.totalProjects, icon: Database, color: "text-blue-600", bg: "bg-blue-100" },
    { title: "Carbon Captured", value: `${stats.totalCarbonCaptured.toLocaleString()} tCO2e`, icon: Leaf, color: "text-emerald-600", bg: "bg-emerald-100" },
    { title: "Registered Stakeholders", value: stats.totalStakeholders, icon: Users, color: "text-indigo-600", bg: "bg-indigo-100" },
    { title: "Total MRV Entries", value: stats.totalMrvEntries, icon: Activity, color: "text-teal-600", bg: "bg-teal-100" },
  ];

  const chartData = [
    { name: 'Pending', value: stats.pendingProjects, color: '#f59e0b' },
    { name: 'Verified', value: stats.verifiedProjects, color: '#10b981' },
    { name: 'Active', value: stats.activeProjects, color: '#3b82f6' },
    { name: 'Flagged', value: stats.flaggedProjects, color: '#f43f5e' },
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.1 } }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
  };

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col gap-2">
        <h1 className="text-4xl text-foreground">Registry Overview</h1>
        <p className="text-muted-foreground">Blockchain-verified blue carbon initiatives at a glance.</p>
      </div>

      <motion.div 
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
      >
        {statCards.map((card, i) => (
          <motion.variants key={i} variants={itemVariants}>
            <div className="bg-card p-6 rounded-2xl border shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] hover:shadow-[0_8px_30px_-4px_rgba(0,0,0,0.1)] transition-all duration-300 hover:-translate-y-1 relative overflow-hidden group">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-2">{card.title}</p>
                  <h3 className="text-3xl font-display font-bold text-foreground">{card.value}</h3>
                </div>
                <div className={`p-3 rounded-xl ${card.bg} ${card.color} group-hover:scale-110 transition-transform duration-300`}>
                  <card.icon size={24} />
                </div>
              </div>
              <div className={`absolute -bottom-4 -right-4 w-24 h-24 ${card.bg} rounded-full opacity-20 blur-2xl group-hover:blur-xl transition-all duration-500`} />
            </div>
          </motion.variants>
        ))}
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3, duration: 0.4 }}
          className="lg:col-span-2 bg-card border rounded-2xl shadow-sm p-6"
        >
          <h3 className="text-lg font-bold font-display mb-6">Project Status Distribution</h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                <RechartsTooltip 
                  cursor={{fill: '#f1f5f9'}}
                  contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)'}}
                />
                <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={60}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4, duration: 0.4 }}
          className="bg-gradient-to-br from-primary to-primary/80 rounded-2xl shadow-xl shadow-primary/20 p-8 text-white relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4" />
          
          <h3 className="text-xl font-display font-bold mb-2 relative z-10">POPI Verification</h3>
          <p className="text-primary-foreground/80 text-sm mb-8 relative z-10 leading-relaxed">
            Proof of Public Involvement (POPI) ensures transparency. Community stakeholders review MRV data.
          </p>

          <div className="space-y-4 relative z-10">
            <div className="bg-white/10 rounded-xl p-4 backdrop-blur-sm border border-white/10">
              <div className="flex items-center gap-3 mb-1">
                <CheckCircle size={18} className="text-emerald-400" />
                <span className="font-semibold">≥ 70% Confirm</span>
              </div>
              <p className="text-xs text-primary-foreground/70 ml-7">Project receives Verified status and is permanently logged.</p>
            </div>

            <div className="bg-white/10 rounded-xl p-4 backdrop-blur-sm border border-white/10">
              <div className="flex items-center gap-3 mb-1">
                <AlertTriangle size={18} className="text-rose-400" />
                <span className="font-semibold">≥ 30% Flag</span>
              </div>
              <p className="text-xs text-primary-foreground/70 ml-7">Project is flagged for manual audit by registry operators.</p>
            </div>
            
            <div className="pt-4 flex items-center justify-between border-t border-white/10">
              <span className="text-sm font-medium text-primary-foreground/80">Total POPI Votes Cast</span>
              <span className="text-2xl font-display font-bold">{stats.totalVotes}</span>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
