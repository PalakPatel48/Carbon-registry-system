import { useState } from "react";
import { useListProjects, useCreateProject } from "@workspace/api-client-react";
import { Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { MapPin, Plus, Calendar, AlertCircle, Leaf } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useToast } from "@/hooks/use-toast";

const createProjectSchema = z.object({
  projectName: z.string().min(3, "Project name is required"),
  location: z.string().min(3, "Location is required"),
  carbonOffsetType: z.enum(["mangrove", "seagrass", "coastal"]),
  startDate: z.string().min(1, "Start date is required"),
  carbonCaptured: z.coerce.number().min(0, "Must be positive"),
});

type CreateProjectForm = z.infer<typeof createProjectSchema>;

export function Projects() {
  const [filter, setFilter] = useState<string>("all");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const { data: projects, isLoading, error } = useListProjects(
    filter === "all" ? undefined : { status: filter as any }
  );

  const createMutation = useCreateProject({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
        setIsModalOpen(false);
        reset();
        toast({ title: "Success", description: "Project created successfully." });
      },
      onError: (err: any) => {
        toast({ title: "Error", description: err.message || "Failed to create project", variant: "destructive" });
      }
    }
  });

  const { register, handleSubmit, formState: { errors, isSubmitting }, reset } = useForm<CreateProjectForm>({
    resolver: zodResolver(createProjectSchema),
    defaultValues: {
      carbonOffsetType: "mangrove"
    }
  });

  const onSubmit = (data: CreateProjectForm) => {
    createMutation.mutate({ data });
  };

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h1 className="text-4xl text-foreground">Projects</h1>
          <p className="text-muted-foreground mt-2">Manage carbon offset projects and monitor verification status.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 bg-gradient-to-r from-primary to-primary/80 text-white px-6 py-3 rounded-xl font-semibold shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200"
        >
          <Plus size={20} />
          New Project
        </button>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {["all", "pending", "verified", "active", "flagged"].map((status) => (
          <button
            key={status}
            onClick={() => setFilter(status)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap border ${
              filter === status 
                ? "bg-slate-800 text-white border-slate-800 shadow-md" 
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:border-slate-300"
            }`}
          >
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1,2,3,4,5,6].map(i => <div key={i} className="h-64 bg-slate-100 rounded-2xl animate-pulse" />)}
        </div>
      ) : error ? (
        <div className="p-8 bg-rose-50 text-rose-600 rounded-2xl border border-rose-200 flex items-center gap-3">
          <AlertCircle size={24} />
          <span>Failed to load projects. Ensure the backend is running.</span>
        </div>
      ) : projects?.length === 0 ? (
        <div className="py-20 text-center bg-card border border-dashed rounded-3xl">
          <Leaf size={48} className="mx-auto text-slate-300 mb-4" />
          <h3 className="text-xl font-bold text-foreground">No Projects Found</h3>
          <p className="text-muted-foreground mt-2 max-w-md mx-auto">There are currently no projects matching this status. Create a new one to get started.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects?.map((project, i) => (
            <Link key={project.id} href={`/projects/${project.id}`}>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="bg-card border rounded-2xl p-6 cursor-pointer group hover:border-primary/40 hover:shadow-[0_8px_30px_-4px_rgba(0,0,0,0.1)] transition-all duration-300 flex flex-col h-full"
              >
                <div className="flex justify-between items-start mb-4">
                  <StatusBadge status={project.status} />
                  <span className="text-xs font-semibold px-2 py-1 bg-slate-100 text-slate-600 rounded-md uppercase tracking-wider">
                    {project.carbonOffsetType}
                  </span>
                </div>
                
                <h3 className="text-xl font-bold font-display text-foreground mb-2 group-hover:text-primary transition-colors line-clamp-2">
                  {project.projectName}
                </h3>
                
                <div className="flex items-center gap-2 text-sm text-muted-foreground mb-6">
                  <MapPin size={16} className="text-slate-400" />
                  <span className="truncate">{project.location}</span>
                </div>
                
                <div className="mt-auto pt-4 border-t flex justify-between items-end">
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Carbon Captured</p>
                    <p className="font-bold text-emerald-600 text-lg leading-none">{project.carbonCaptured.toLocaleString()} <span className="text-xs text-emerald-600/70 font-normal">tCO2e</span></p>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-slate-400 font-medium">
                    <Calendar size={14} />
                    {new Date(project.startDate).getFullYear()}
                  </div>
                </div>
              </motion.div>
            </Link>
          ))}
        </div>
      )}

      {/* Modal - built directly for reliability instead of relying on uncertain Radix imports */}
      <AnimatePresence>
        {isModalOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50"
              onClick={() => setIsModalOpen(false)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-lg bg-card rounded-2xl shadow-2xl z-50 p-6 sm:p-8 max-h-[90vh] overflow-y-auto"
            >
              <h2 className="text-2xl font-display font-bold mb-6">Create New Project</h2>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                
                <div className="space-y-2">
                  <label className="text-sm font-medium">Project Name</label>
                  <input {...register("projectName")} className="w-full px-4 py-3 rounded-xl border bg-slate-50 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" placeholder="e.g. Mangrove Restoration Delta" />
                  {errors.projectName && <p className="text-xs text-rose-500">{errors.projectName.message}</p>}
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Location</label>
                  <input {...register("location")} className="w-full px-4 py-3 rounded-xl border bg-slate-50 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" placeholder="e.g. Coastal Region, Country" />
                  {errors.location && <p className="text-xs text-rose-500">{errors.location.message}</p>}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Offset Type</label>
                    <select {...register("carbonOffsetType")} className="w-full px-4 py-3 rounded-xl border bg-slate-50 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all">
                      <option value="mangrove">Mangrove</option>
                      <option value="seagrass">Seagrass</option>
                      <option value="coastal">Coastal</option>
                    </select>
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Start Date</label>
                    <input type="date" {...register("startDate")} className="w-full px-4 py-3 rounded-xl border bg-slate-50 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" />
                    {errors.startDate && <p className="text-xs text-rose-500">{errors.startDate.message}</p>}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Est. Carbon Captured (tCO2e)</label>
                  <input type="number" {...register("carbonCaptured")} className="w-full px-4 py-3 rounded-xl border bg-slate-50 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" placeholder="0" />
                  {errors.carbonCaptured && <p className="text-xs text-rose-500">{errors.carbonCaptured.message}</p>}
                </div>

                <div className="pt-4 flex justify-end gap-3">
                  <button type="button" onClick={() => setIsModalOpen(false)} className="px-5 py-2.5 rounded-xl font-medium text-slate-600 hover:bg-slate-100 transition-colors">
                    Cancel
                  </button>
                  <button type="submit" disabled={isSubmitting || createMutation.isPending} className="px-6 py-2.5 rounded-xl font-semibold bg-primary text-white shadow-lg shadow-primary/20 hover:shadow-xl hover:bg-primary/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed">
                    {createMutation.isPending ? "Creating..." : "Create Project"}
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
