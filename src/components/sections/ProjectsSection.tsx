"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { ProjectCaseStudyModal } from "./ProjectCaseStudyModal";
import { ExternalLink, Github, Sparkles, Layers, ArrowUpRight, Cpu, Zap, Lock, Gamepad2, ShoppingBag } from "lucide-react";
import { PORTFOLIO_DATA, Project } from "@/data/portfolio";

export function ProjectsSection() {
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  return (
    <section id="projects" className="py-24 px-4 sm:px-6 lg:px-8 relative">
      <div className="max-w-7xl mx-auto space-y-16">
        {/* Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center space-x-2 text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-widest">
            <Layers className="w-3.5 h-3.5" />
            <span>Featured Engineering Work</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-extrabold text-slate-900 dark:text-white">
            Architected Projects
          </h2>
          <p className="max-w-2xl mx-auto text-sm sm:text-base text-slate-500 dark:text-slate-400">
            Real-world enterprise systems, AI vision tools, and SaaS platforms built with high reliability and performance in mind.
          </p>
        </div>

        {/* Project Cards Stack */}
        <div className="space-y-12">
          {PORTFOLIO_DATA.projects.map((project, idx) => (
            <motion.div
              key={project.id}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: idx * 0.15 }}
              className="group relative rounded-3xl border border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl shadow-xl hover:shadow-2xl hover:shadow-blue-500/10 hover:border-blue-500/40 transition-all duration-500 overflow-hidden"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                {/* Visual Media Graphic Banner (5 Cols) */}
                <div className="lg:col-span-5 relative min-h-[280px] lg:min-h-[420px] bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950 p-6 flex flex-col justify-between overflow-hidden">
                  {/* Subtle Grid Pattern Overlay */}
                  <div className="absolute inset-0 bg-[radial-gradient(#3b82f6_1px,transparent_1px)] [background-size:16px_16px] opacity-20 pointer-events-none" />

                  {/* Badge Header */}
                  <div className="relative z-10 flex items-center justify-between">
                    <span className="px-3 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-300 text-xs font-semibold backdrop-blur-md">
                      {project.category}
                    </span>
                    <span className="text-slate-400 text-xs font-mono">
                      0{idx + 1} / 0{PORTFOLIO_DATA.projects.length}
                    </span>
                  </div>

                  {/* Abstract Tech Graphic Mockup */}
                  <div className="relative z-10 my-auto text-center py-6 space-y-4">
                    <div className={`w-20 h-20 mx-auto rounded-3xl backdrop-blur-xl flex items-center justify-center shadow-2xl group-hover:scale-115 transition-transform duration-500 border ${
                      project.id === "game-lounge"
                        ? "bg-gradient-to-br from-emerald-600/40 to-cyan-600/40 border-emerald-400/50 shadow-emerald-500/50"
                        : project.id === "qaleb-website"
                        ? "bg-gradient-to-br from-emerald-600/40 to-teal-600/40 border-emerald-400/50 shadow-emerald-500/50"
                        : project.id === "ismail-portfolio"
                        ? "bg-gradient-to-br from-rose-600/40 to-violet-600/40 border-rose-400/50 shadow-rose-500/50"
                        : "bg-gradient-to-br from-blue-600/40 to-indigo-600/40 border-blue-400/50 shadow-blue-500/50"
                    }`}>
                      {project.id === "game-lounge" && <Gamepad2 className="w-10 h-10 text-emerald-400" />}
                      {project.id === "qaleb-website" && <ShoppingBag className="w-10 h-10 text-emerald-400" />}
                      {project.id === "mbc-dent" && <Cpu className="w-10 h-10 text-cyan-400" />}
                      {project.id === "educational-lms" && <Layers className="w-10 h-10 text-blue-400" />}
                      {project.id === "retina" && <Zap className="w-10 h-10 text-amber-400" />}
                      {project.id === "ismail-portfolio" && <Sparkles className="w-10 h-10 text-rose-400" />}
                    </div>

                    <div className="space-y-1">
                      <h4 className="text-xl font-bold text-white tracking-wide">
                        {project.title}
                      </h4>
                      <p className="text-xs text-blue-200/80">
                        {project.subtitle}
                      </p>
                    </div>
                  </div>

                  {/* Key Metrics Chips */}
                  <div className="relative z-10 flex flex-wrap gap-2 pt-4 border-t border-slate-700/50">
                    {project.metrics.map((metric, mIdx) => (
                      <span
                        key={mIdx}
                        className="px-2.5 py-1 rounded-lg bg-slate-800/80 border border-slate-700 text-[11px] font-mono text-emerald-400"
                      >
                        {metric}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Project Details Content (7 Cols) */}
                <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-between space-y-6">
                  <div className="space-y-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                          {project.title}
                        </h3>
                        <p className="text-sm font-semibold text-blue-600 dark:text-blue-400 mt-1">
                          {project.subtitle}
                        </p>
                      </div>
                    </div>

                    <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed">
                      {project.description}
                    </p>

                    {/* Tech Badges */}
                    <div className="flex flex-wrap gap-2 pt-2">
                      {project.technologies.map((tech) => (
                        <span
                          key={tech}
                          className="px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700/60"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Bottom Action Footer */}
                  <div className="pt-6 border-t border-slate-200/80 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-4">
                    <button
                      onClick={() => setSelectedProject(project)}
                      className="inline-flex items-center space-x-1.5 text-xs font-bold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 group/btn"
                    >
                      <span>Explore Case Study & Challenges</span>
                      <ArrowUpRight className="w-4 h-4 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5 transition-transform" />
                    </button>

                    <div className="flex items-center space-x-3">
                      {project.githubUrl === "private" ? (
                        <span
                          className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl border border-amber-500/30 bg-amber-500/10 text-xs font-semibold text-amber-600 dark:text-amber-400"
                          title="Client project under NDA (Private Repository)"
                        >
                          <Lock className="w-3.5 h-3.5" />
                          <span>Private (NDA)</span>
                        </span>
                      ) : (
                        <a
                          href={project.githubUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-800/80 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:border-blue-500 transition-colors"
                        >
                          <Github className="w-3.5 h-3.5" />
                          <span>Code</span>
                        </a>
                      )}

                      <a
                        href={project.liveUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors shadow-md shadow-blue-500/20"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Live Demo</span>
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      <ProjectCaseStudyModal selectedProject={selectedProject} setSelectedProject={setSelectedProject} />
    </section>
  );
}
