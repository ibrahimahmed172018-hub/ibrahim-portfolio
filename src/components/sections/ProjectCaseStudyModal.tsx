"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Github, CheckCircle2, ShieldAlert, X, Lock } from "lucide-react";
import { Project } from "@/data/portfolio";

interface ProjectCaseStudyModalProps {
  selectedProject: Project | null;
  setSelectedProject: (project: Project | null) => void;
}

export function ProjectCaseStudyModal({ selectedProject, setSelectedProject }: ProjectCaseStudyModalProps) {
  return (
  <AnimatePresence>
    {selectedProject && (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setSelectedProject(null)}
          className="fixed inset-0 bg-slate-950/70 backdrop-blur-md"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
          className="relative w-full max-w-3xl overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl z-10 my-8 max-h-[85vh] flex flex-col"
        >
          {/* Modal Header */}
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-6 py-5 bg-slate-50/50 dark:bg-slate-900/50">
            <div>
              <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                {selectedProject.category}
              </span>
              <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
                {selectedProject.title} — Architectural Breakdown
              </h3>
            </div>

            <button
              onClick={() => setSelectedProject(null)}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Modal Body */}
          <div className="p-6 sm:p-8 space-y-6 overflow-y-auto">
            <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed">
              {selectedProject.fullDescription}
            </p>

            {/* Technical Challenges */}
            <div className="space-y-3">
              <div className="flex items-center space-x-2 text-xs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
                <ShieldAlert className="w-4 h-4" />
                <span>Key Engineering Challenges</span>
              </div>
              <ul className="space-y-2">
                {selectedProject.challenges.map((ch, idx) => (
                  <li
                    key={idx}
                    className="p-3 rounded-xl border border-amber-200/50 dark:border-amber-900/30 bg-amber-50/40 dark:bg-amber-950/20 text-xs text-slate-700 dark:text-slate-300 flex items-start space-x-2.5"
                  >
                    <span className="font-mono text-amber-500 font-bold">•</span>
                    <span>{ch}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Solutions & Innovations */}
            <div className="space-y-3">
              <div className="flex items-center space-x-2 text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                <CheckCircle2 className="w-4 h-4" />
                <span>Architectural Solutions</span>
              </div>
              <ul className="space-y-2">
                {selectedProject.solutions.map((sol, idx) => (
                  <li
                    key={idx}
                    className="p-3 rounded-xl border border-emerald-200/50 dark:border-emerald-900/30 bg-emerald-50/40 dark:bg-emerald-950/20 text-xs text-slate-700 dark:text-slate-300 flex items-start space-x-2.5"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{sol}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Modal Footer */}
          <div className="border-t border-slate-200 dark:border-slate-800 p-5 bg-slate-50/50 dark:bg-slate-900/50 flex justify-between items-center">
            {selectedProject.githubUrl === "private" ? (
              <span
                className="text-xs font-semibold text-amber-600 dark:text-amber-400 flex items-center space-x-1"
                title="Client project under NDA (Private Repository)"
              >
                <Lock className="w-4 h-4" />
                <span>Private Repository (Client NDA)</span>
              </span>
            ) : (
              <a
                href={selectedProject.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-blue-600 flex items-center space-x-1"
              >
                <Github className="w-4 h-4" />
                <span>View Repository</span>
              </a>
            )}

            <a
              href={selectedProject.liveUrl}
              target="_blank"
              rel="noreferrer"
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs transition-colors"
            >
              Visit Live Demo
            </a>
          </div>
        </motion.div>
      </div>
    )}
  </AnimatePresence>
  );
}
