import { useState } from "react";
import { useListStakeholders, useRegisterStakeholder, useVerifyStakeholder } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { CheckCircle2, XCircle, Plus, Users, Shield, Building2, Trees } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useToast } from "@/hooks/use-toast";

const stakeholderSchema = z.object({
  name: z.string().min(2, "Name required"),
  email: z.string().email("Invalid email"),
  type: z.enum(["company", "NGO", "community"]),
});

export function Stakeholders() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: stakeholders, isLoading } = useListStakeholders();
  
  const registerMutation = useRegisterStakeholder({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/users"] });
        setIsModalOpen(false);
        form.reset();
        toast({ title: "Registered", description: "Stakeholder successfully added to the registry." });
      },
      onError: (err: any) => toast({ title: "Error", description: err.message, variant: "destructive" })
    }
  });

  const verifyMutation = useVerifyStakeholder({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/users"] });
        toast({ title: "Verified", description: "Stakeholder KYC/Verification completed." });
      }
    }
  });

  const form = useForm<z.infer<typeof stakeholderSchema>>({
    resolver: zodResolver(stakeholderSchema),
    defaultValues: { type: "company" }
  });

  const getTypeIcon = (type: string) => {
    switch(type) {
      case 'company': return <Building2 size={16} className="text-blue-500" />;
      case 'NGO': return <Shield size={16} className="text-emerald-500" />;
      case 'community': return <Trees size={16} className="text-amber-500" />;
      default: return <Users size={16} />;
    }
  };

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h1 className="text-4xl text-foreground">Stakeholder Registry</h1>
          <p className="text-muted-foreground mt-2">Manage organizations and communities participating in POPI.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 bg-slate-900 text-white px-6 py-3 rounded-xl font-semibold shadow-lg hover:shadow-xl hover:bg-slate-800 transition-all duration-200"
        >
          <Plus size={20} />
          Register Stakeholder
        </button>
      </div>

      <div className="bg-card border rounded-3xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 border-b">
              <tr>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">ID</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Organization</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Contact</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                <tr><td colSpan={5} className="p-8 text-center text-slate-400">Loading...</td></tr>
              ) : stakeholders?.length === 0 ? (
                <tr><td colSpan={5} className="p-12 text-center text-slate-500">No stakeholders registered.</td></tr>
              ) : (
                stakeholders?.map((sh) => (
                  <tr key={sh.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4 font-mono text-sm text-slate-500">#{sh.id}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center shrink-0 border">
                          {getTypeIcon(sh.type)}
                        </div>
                        <div>
                          <p className="font-bold text-foreground">{sh.name}</p>
                          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{sh.type}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm">{sh.email}</td>
                    <td className="px-6 py-4">
                      {sh.verified ? (
                        <div className="flex items-center gap-1.5 text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-md w-fit font-medium text-xs border border-emerald-100">
                          <CheckCircle2 size={14}/> Verified
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 text-amber-600 bg-amber-50 px-2.5 py-1 rounded-md w-fit font-medium text-xs border border-amber-100">
                          <XCircle size={14}/> Pending KYC
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {!sh.verified && (
                        <button
                          onClick={() => verifyMutation.mutate({ id: sh.id })}
                          disabled={verifyMutation.isPending}
                          className="text-xs font-semibold text-primary hover:text-primary/80 bg-primary/10 hover:bg-primary/20 px-3 py-1.5 rounded-lg transition-colors"
                        >
                          Verify Account
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <>
            <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50" onClick={()=>setIsModalOpen(false)} />
            <motion.div initial={{opacity:0, scale:0.95, y:20}} animate={{opacity:1, scale:1, y:0}} exit={{opacity:0, scale:0.95, y:20}} className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md bg-card rounded-2xl shadow-2xl z-50 p-6 sm:p-8">
              <h2 className="text-2xl font-display font-bold mb-6">Register Stakeholder</h2>
              
              <form onSubmit={form.handleSubmit(data => registerMutation.mutate({ data }))} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Organization Name</label>
                  <input {...form.register("name")} className="w-full px-4 py-3 rounded-xl border bg-slate-50 focus:bg-white focus:ring-2 focus:ring-primary/20" placeholder="Name" />
                  {form.formState.errors.name && <p className="text-xs text-rose-500">{form.formState.errors.name.message}</p>}
                </div>
                
                <div className="space-y-2">
                  <label className="text-sm font-medium">Email Contact</label>
                  <input type="email" {...form.register("email")} className="w-full px-4 py-3 rounded-xl border bg-slate-50 focus:bg-white focus:ring-2 focus:ring-primary/20" placeholder="contact@org.com" />
                  {form.formState.errors.email && <p className="text-xs text-rose-500">{form.formState.errors.email.message}</p>}
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Stakeholder Type</label>
                  <select {...form.register("type")} className="w-full px-4 py-3 rounded-xl border bg-slate-50 focus:bg-white focus:ring-2 focus:ring-primary/20">
                    <option value="company">Corporate Entity</option>
                    <option value="NGO">Non-Governmental Organization</option>
                    <option value="community">Local Community Group</option>
                  </select>
                </div>

                <div className="pt-4 flex justify-end gap-3">
                  <button type="button" onClick={()=>setIsModalOpen(false)} className="px-5 py-2.5 rounded-xl font-medium text-slate-600 hover:bg-slate-100">Cancel</button>
                  <button type="submit" disabled={registerMutation.isPending} className="px-6 py-2.5 rounded-xl font-semibold bg-slate-900 text-white shadow-lg hover:bg-slate-800 disabled:opacity-50">
                    {registerMutation.isPending ? "Registering..." : "Register"}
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
