import { useState } from "react";
import { useParams } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { 
  useGetProject, 
  useGetMrvData, 
  useSubmitMrvData,
  useGetVoteSummary,
  useListVotes,
  useSubmitVote
} from "@workspace/api-client-react";
import { format } from "date-fns";
import { 
  MapPin, Calendar, Activity, 
  ShieldCheck, AlertTriangle, Scale, Plus, ThumbsUp, Flag
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

import { StatusBadge } from "@/components/ui/StatusBadge";
import { HashDisplay } from "@/components/ui/HashDisplay";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

// --- Schemas ---
const mrvSchema = z.object({
  date: z.string().min(1, "Date required"),
  measurementData: z.string().refine((val) => {
    try { JSON.parse(val); return true; } catch { return false; }
  }, "Must be valid JSON object"),
  submittedBy: z.coerce.number().min(1, "Stakeholder ID required")
});

const voteSchema = z.object({
  userId: z.coerce.number().min(1, "Stakeholder ID required"),
  voteType: z.enum(["confirm", "flag"]),
  comment: z.string().optional()
});

// --- Component ---
export function ProjectDetail() {
  const params = useParams<{ id: string }>();
  const projectId = parseInt(params.id || "0", 10);
  const [activeTab, setActiveTab] = useState<"overview" | "mrv" | "votes">("overview");
  
  const [isMrvModalOpen, setIsMrvModalOpen] = useState(false);
  const [isVoteModalOpen, setIsVoteModalOpen] = useState(false);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Queries
  const { data: project, isLoading: loadingProject } = useGetProject(projectId);
  const { data: mrvData } = useGetMrvData(projectId, { query: { enabled: activeTab === "mrv" } as any });
  const { data: voteSummary } = useGetVoteSummary(projectId, { query: { enabled: activeTab === "votes" } as any });
  const { data: votesList } = useListVotes(projectId, { query: { enabled: activeTab === "votes" } as any });

  // Mutations
  const mrvMutation = useSubmitMrvData({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/mrv`] });
        setIsMrvModalOpen(false);
        mrvForm.reset();
        toast({ title: "Success", description: "MRV data submitted and hashed on blockchain." });
      },
      onError: (err: any) => toast({ title: "Error", description: err.message, variant: "destructive" })
    }
  });

  const voteMutation = useSubmitVote({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/votes`] });
        queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/votes/summary`] });
        queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}`] }); // Status might change
        setIsVoteModalOpen(false);
        voteForm.reset();
        toast({ title: "Vote Cast", description: "Your POPI vote has been securely recorded." });
      },
      onError: (err: any) => toast({ title: "Error", description: err.message, variant: "destructive" })
    }
  });

  // Forms
  const mrvForm = useForm<z.infer<typeof mrvSchema>>({
    resolver: zodResolver(mrvSchema),
    defaultValues: { measurementData: '{\n  "biomass_kg": 0,\n  "area_sqm": 0\n}' }
  });

  const voteForm = useForm<z.infer<typeof voteSchema>>({
    resolver: zodResolver(voteSchema),
    defaultValues: { voteType: "confirm" }
  });

  if (loadingProject) return <div className="h-64 animate-pulse bg-slate-100 rounded-3xl" />;
  if (!project) return <div>Project not found</div>;

  return (
    <div className="space-y-8 pb-20">
      {/* Header */}
      <div className="bg-card rounded-3xl border shadow-sm p-6 sm:p-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4" />
        
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 relative z-10">
          <div className="space-y-4 max-w-2xl">
            <div className="flex items-center gap-3">
              <StatusBadge status={project.status} className="text-sm px-4 py-1.5" />
              <span className="text-sm font-semibold px-3 py-1.5 bg-slate-100 text-slate-600 rounded-full uppercase tracking-wider">
                {project.carbonOffsetType}
              </span>
            </div>
            
            <h1 className="text-4xl sm:text-5xl font-display font-bold text-foreground tracking-tight">
              {project.projectName}
            </h1>
            
            <div className="flex flex-wrap items-center gap-4 text-sm text-slate-500 font-medium">
              <div className="flex items-center gap-1.5"><MapPin size={16}/> {project.location}</div>
              <div className="flex items-center gap-1.5"><Calendar size={16}/> Started {format(new Date(project.startDate), 'MMM yyyy')}</div>
              <div className="flex items-center gap-1.5"><Activity size={16}/> ID: {project.id}</div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-100 rounded-2xl p-6 shrink-0 md:w-64 flex flex-col justify-center items-center text-center">
            <p className="text-sm text-emerald-800 font-semibold mb-1 uppercase tracking-widest">Verified Offset</p>
            <p className="text-4xl font-display font-bold text-emerald-600 leading-none">
              {project.carbonCaptured.toLocaleString()}
            </p>
            <p className="text-xs text-emerald-600/70 font-medium mt-1">Tonnes CO2e</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-border gap-8 overflow-x-auto scrollbar-none px-2">
        {(["overview", "mrv", "votes"] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={cn(
              "pb-4 text-sm font-semibold capitalize transition-all relative whitespace-nowrap",
              activeTab === tab ? "text-primary" : "text-muted-foreground hover:text-slate-800"
            )}
          >
            {tab === "mrv" ? "MRV Data" : tab === "votes" ? "POPI Voting" : "Overview"}
            {activeTab === tab && (
              <motion.div layoutId="activeTab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />
            )}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="min-h-[400px]">
        {activeTab === "overview" && (
          <motion.div initial={{opacity:0, y:10}} animate={{opacity:1, y:0}} className="grid md:grid-cols-2 gap-6">
            <div className="bg-card border rounded-2xl p-6 shadow-sm">
              <h3 className="text-lg font-bold font-display mb-4">Project Information</h3>
              <dl className="space-y-4 text-sm">
                <div className="grid grid-cols-3 gap-2 py-3 border-b border-slate-100">
                  <dt className="text-muted-foreground font-medium">Registry Date</dt>
                  <dd className="col-span-2 text-foreground font-semibold">{format(new Date(project.createdAt), 'PPP')}</dd>
                </div>
                <div className="grid grid-cols-3 gap-2 py-3 border-b border-slate-100">
                  <dt className="text-muted-foreground font-medium">Status</dt>
                  <dd className="col-span-2 font-semibold capitalize">{project.status}</dd>
                </div>
                <div className="grid grid-cols-3 gap-2 py-3 border-b border-slate-100">
                  <dt className="text-muted-foreground font-medium">Stakeholders</dt>
                  <dd className="col-span-2 text-foreground font-semibold">
                    {project.stakeholderIds.length > 0 ? project.stakeholderIds.join(', ') : 'None registered'}
                  </dd>
                </div>
              </dl>
            </div>
            
            <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-lg relative overflow-hidden">
              <div className="absolute top-4 right-4 text-slate-700/50"><Scale size={120} /></div>
              <h3 className="text-lg font-bold font-display mb-2 relative z-10 text-slate-200">Immutable Ledger</h3>
              <p className="text-sm text-slate-400 mb-6 relative z-10 max-w-sm">All measurements and POPI votes for this project are cryptographically secured using SHA-256 hashing.</p>
              
              <div className="space-y-3 relative z-10">
                <div className="bg-slate-800/80 p-3 rounded-lg border border-slate-700/50">
                  <p className="text-xs text-slate-500 mb-1">Contract Address (Simulated)</p>
                  <p className="font-mono text-xs text-emerald-400 truncate">0x{(project.id * 888823489).toString(16).padStart(40, '0')}</p>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === "mrv" && (
          <motion.div initial={{opacity:0, y:10}} animate={{opacity:1, y:0}} className="space-y-6">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-xl font-bold font-display">Measurement, Reporting & Verification</h3>
                <p className="text-sm text-muted-foreground">Ecological data submissions linked to blockchain.</p>
              </div>
              <button 
                onClick={() => setIsMrvModalOpen(true)}
                className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg font-medium hover:bg-primary/90 transition-colors shadow-sm"
              >
                <Plus size={18} /> Submit Data
              </button>
            </div>

            {mrvData?.length === 0 ? (
              <div className="py-12 text-center border-2 border-dashed rounded-2xl">
                <p className="text-muted-foreground">No MRV data submitted yet.</p>
              </div>
            ) : (
              <div className="bg-card border rounded-2xl overflow-hidden shadow-sm">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-slate-500 uppercase font-semibold text-xs border-b">
                    <tr>
                      <th className="px-6 py-4">Date</th>
                      <th className="px-6 py-4">Data Payload</th>
                      <th className="px-6 py-4">Cryptographic Hash</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {mrvData?.map(mrv => (
                      <tr key={mrv.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4 font-medium">{format(new Date(mrv.date), 'PP')}</td>
                        <td className="px-6 py-4 text-slate-600 font-mono text-xs max-w-xs truncate">
                          {JSON.stringify(mrv.measurementData)}
                        </td>
                        <td className="px-6 py-4">
                          <HashDisplay hash={mrv.hash} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </motion.div>
        )}

        {activeTab === "votes" && (
          <motion.div initial={{opacity:0, y:10}} animate={{opacity:1, y:0}} className="space-y-8">
            {/* POPI Summary Card */}
            {voteSummary && (
              <div className="bg-card border rounded-3xl p-8 shadow-sm">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
                  <div>
                    <h3 className="text-2xl font-bold font-display mb-2">POPI Consensus</h3>
                    <p className="text-muted-foreground text-sm max-w-md">
                      Proof of Public Involvement requires ≥70% confirmation from registered stakeholders to achieve <span className="font-semibold text-emerald-600">Verified</span> status.
                    </p>
                  </div>
                  <button 
                    onClick={() => setIsVoteModalOpen(true)}
                    className="flex items-center justify-center gap-2 bg-slate-900 text-white px-6 py-3 rounded-xl font-semibold hover:bg-slate-800 transition-colors shadow-lg"
                  >
                    Cast Vote
                  </button>
                </div>

                <div className="space-y-4 max-w-3xl">
                  <div className="flex justify-between items-end mb-2">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="text-emerald-500" />
                      <span className="font-bold text-xl">{voteSummary.confirmPercent}%</span>
                      <span className="text-sm text-slate-500">Confirm ({voteSummary.confirmVotes})</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-slate-500">Flag ({voteSummary.flagVotes})</span>
                      <span className="font-bold text-xl">{voteSummary.flagPercent}%</span>
                      <AlertTriangle className="text-rose-500" />
                    </div>
                  </div>
                  
                  <div className="w-full bg-slate-100 rounded-full h-4 flex overflow-hidden shadow-inner p-0.5">
                    <div className="bg-emerald-500 rounded-full h-full transition-all duration-1000 ease-out relative" style={{width: `${voteSummary.confirmPercent}%`}}>
                      {voteSummary.confirmPercent >= 70 && <div className="absolute inset-0 bg-white/20 animate-pulse" />}
                    </div>
                    <div className="bg-transparent h-full transition-all duration-1000 ease-out" style={{width: `${100 - voteSummary.confirmPercent - voteSummary.flagPercent}%`}} />
                    <div className="bg-rose-500 rounded-full h-full transition-all duration-1000 ease-out" style={{width: `${voteSummary.flagPercent}%`}} />
                  </div>
                  
                  <div className="flex justify-between text-xs font-semibold text-slate-400 px-1">
                    <span>0%</span>
                    <span className="relative before:absolute before:-top-6 before:left-1/2 before:-translate-x-1/2 before:w-0.5 before:h-4 before:bg-slate-300">70% Threshold</span>
                    <span>100%</span>
                  </div>
                </div>
              </div>
            )}

            {/* Votes List */}
            <div className="space-y-4">
              <h4 className="font-bold font-display text-lg">Immutable Vote Ledger</h4>
              {votesList?.length === 0 ? (
                <p className="text-slate-500 text-sm italic">No votes cast yet.</p>
              ) : (
                <div className="grid gap-3">
                  {votesList?.map(vote => (
                    <div key={vote.id} className="bg-white border rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm hover:shadow-md transition-shadow">
                      <div className="flex items-center gap-4">
                        <div className={cn(
                          "w-10 h-10 rounded-full flex items-center justify-center shrink-0",
                          vote.voteType === 'confirm' ? "bg-emerald-100 text-emerald-600" : "bg-rose-100 text-rose-600"
                        )}>
                          {vote.voteType === 'confirm' ? <ThumbsUp size={18}/> : <Flag size={18}/>}
                        </div>
                        <div>
                          <p className="font-semibold text-sm">Stakeholder #{vote.userId}</p>
                          <p className="text-xs text-slate-500">{format(new Date(vote.timestamp), 'PPp')}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 shrink-0 sm:w-1/2 justify-between">
                        <p className="text-sm italic text-slate-600 truncate max-w-[200px]">{vote.comment || "No comment"}</p>
                        <HashDisplay hash={vote.hash} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </div>

      {/* MRV Modal */}
      <AnimatePresence>
        {isMrvModalOpen && (
          <>
            <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50" onClick={()=>setIsMrvModalOpen(false)} />
            <motion.div initial={{opacity:0, scale:0.95, y:20}} animate={{opacity:1, scale:1, y:0}} exit={{opacity:0, scale:0.95, y:20}} className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-lg bg-card rounded-2xl shadow-2xl z-50 p-6 sm:p-8">
              <h2 className="text-2xl font-display font-bold mb-6">Submit MRV Data</h2>
              <form onSubmit={mrvForm.handleSubmit(data => {
                mrvMutation.mutate({ 
                  id: projectId, 
                  data: { ...data, measurementData: JSON.parse(data.measurementData) }
                });
              })} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Measurement Date</label>
                  <input type="date" {...mrvForm.register("date")} className="w-full px-4 py-2 rounded-xl border bg-slate-50 focus:bg-white focus:ring-2 focus:ring-primary/20" />
                  {mrvForm.formState.errors.date && <p className="text-xs text-rose-500">{mrvForm.formState.errors.date.message}</p>}
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Stakeholder ID</label>
                  <input type="number" {...mrvForm.register("submittedBy")} className="w-full px-4 py-2 rounded-xl border bg-slate-50 focus:bg-white focus:ring-2 focus:ring-primary/20" placeholder="Your ID" />
                  {mrvForm.formState.errors.submittedBy && <p className="text-xs text-rose-500">{mrvForm.formState.errors.submittedBy.message}</p>}
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">JSON Measurement Payload</label>
                  <textarea {...mrvForm.register("measurementData")} rows={5} className="w-full px-4 py-2 rounded-xl border bg-slate-50 focus:bg-white focus:ring-2 focus:ring-primary/20 font-mono text-sm" />
                  {mrvForm.formState.errors.measurementData && <p className="text-xs text-rose-500">{mrvForm.formState.errors.measurementData.message}</p>}
                </div>
                <div className="pt-4 flex justify-end gap-3">
                  <button type="button" onClick={()=>setIsMrvModalOpen(false)} className="px-5 py-2.5 rounded-xl font-medium text-slate-600 hover:bg-slate-100">Cancel</button>
                  <button type="submit" disabled={mrvMutation.isPending} className="px-6 py-2.5 rounded-xl font-semibold bg-primary text-white shadow-lg shadow-primary/20 hover:bg-primary/90 disabled:opacity-50">
                    {mrvMutation.isPending ? "Hashing..." : "Submit to Ledger"}
                  </button>
                </div>
              </form>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Vote Modal */}
      <AnimatePresence>
        {isVoteModalOpen && (
          <>
            <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50" onClick={()=>setIsVoteModalOpen(false)} />
            <motion.div initial={{opacity:0, scale:0.95, y:20}} animate={{opacity:1, scale:1, y:0}} exit={{opacity:0, scale:0.95, y:20}} className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md bg-card rounded-2xl shadow-2xl z-50 p-6 sm:p-8">
              <h2 className="text-2xl font-display font-bold mb-2">Cast POPI Vote</h2>
              <p className="text-sm text-slate-500 mb-6">Your cryptographic signature will be attached to this vote.</p>
              
              <form onSubmit={voteForm.handleSubmit(data => {
                voteMutation.mutate({ id: projectId, data });
              })} className="space-y-5">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Stakeholder ID</label>
                  <input type="number" {...voteForm.register("userId")} className="w-full px-4 py-3 rounded-xl border bg-slate-50 focus:bg-white focus:ring-2 focus:ring-primary/20" placeholder="Your Registered ID" />
                  {voteForm.formState.errors.userId && <p className="text-xs text-rose-500">{voteForm.formState.errors.userId.message}</p>}
                </div>
                
                <div className="space-y-3">
                  <label className="text-sm font-medium">Vote Decision</label>
                  <div className="grid grid-cols-2 gap-3">
                    <label className={cn(
                      "flex items-center justify-center gap-2 p-4 rounded-xl border-2 cursor-pointer transition-all",
                      voteForm.watch("voteType") === "confirm" ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-slate-200 hover:border-slate-300 bg-white"
                    )}>
                      <input type="radio" value="confirm" {...voteForm.register("voteType")} className="sr-only"/>
                      <ThumbsUp size={18} /> Confirm
                    </label>
                    <label className={cn(
                      "flex items-center justify-center gap-2 p-4 rounded-xl border-2 cursor-pointer transition-all",
                      voteForm.watch("voteType") === "flag" ? "border-rose-500 bg-rose-50 text-rose-700" : "border-slate-200 hover:border-slate-300 bg-white"
                    )}>
                      <input type="radio" value="flag" {...voteForm.register("voteType")} className="sr-only"/>
                      <Flag size={18} /> Flag Issue
                    </label>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Comment (Optional)</label>
                  <textarea {...voteForm.register("comment")} rows={3} className="w-full px-4 py-2 rounded-xl border bg-slate-50 focus:bg-white focus:ring-2 focus:ring-primary/20" placeholder="Reasoning for your vote..." />
                </div>

                <div className="pt-2 flex justify-end gap-3">
                  <button type="button" onClick={()=>setIsVoteModalOpen(false)} className="px-5 py-2.5 rounded-xl font-medium text-slate-600 hover:bg-slate-100">Cancel</button>
                  <button type="submit" disabled={voteMutation.isPending} className="px-6 py-2.5 rounded-xl font-semibold bg-slate-900 text-white shadow-lg hover:bg-slate-800 disabled:opacity-50">
                    {voteMutation.isPending ? "Signing..." : "Sign & Vote"}
                  </button>
                </div>
              </form>
            </motion.div>
          </>
        )}
      </AnimatePresence>

    </div>
  );
}
