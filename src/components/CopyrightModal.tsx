import React, { useState } from 'react';
import { 
  X, 
  ShieldCheck, 
  Copyright, 
  User, 
  Mail, 
  GraduationCap, 
  BookOpen, 
  Check, 
  Copy, 
  FileCode, 
  Cpu, 
  ExternalLink 
} from 'lucide-react';

interface CopyrightModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenSyllabusLab?: () => void;
}

export const CopyrightModal: React.FC<CopyrightModalProps> = ({ isOpen, onClose, onOpenSyllabusLab }) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const academicCitation = `Kumar, G. (2026). TrueMed: Distributed Pharmaceutical Database Management Engine with 2-Phase Commit and Range Partitioning [MCA Semester-1 Mini Project: Advanced Database Management Systems]. Master of Computer Applications (MCA). Contact: govindrazbgt2004@gmail.com`;

  const handleCopyCitation = () => {
    navigator.clipboard.writeText(academicCitation);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
      <div 
        className="bg-slate-900 border border-slate-700/80 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 border-b border-slate-800 bg-slate-950/90 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400">
              <Copyright className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-white">Project Ownership & Attribution</h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-teal-950/80 text-teal-300 border border-teal-800">
                  MCA Sem-1 Project
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Official Attribution & Architecture Specification
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-5 text-sm text-slate-300">
          {/* Main Copyright Statement */}
          <div className="p-4 rounded-xl bg-gradient-to-r from-teal-950/40 via-slate-900 to-indigo-950/40 border border-teal-800/40 space-y-2">
            <div className="flex items-center gap-2 text-teal-300 font-bold text-base">
              <ShieldCheck className="w-5 h-5 text-teal-400" />
              <span>Copyright &copy; 2026 Govind Kumar. All Rights Reserved.</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              The <strong>TrueMed Distributed Pharmacy Management System</strong>, including its database schema definitions, 
              range partitioning logic, Two-Phase Commit (2PC) transaction coordinator, Strict 2PL concurrency engine, 
              analytical views, stored procedures, and full-stack architecture, is original work developed for 
              evaluation in <strong>MCA Semester-1: Advanced Database Management Systems (ADBMS)</strong>.
            </p>
          </div>

          {/* Developer / Student Metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 flex items-start gap-3">
              <User className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Author & Developer</span>
                <span className="text-white font-bold text-sm">Govind Kumar</span>
                <span className="text-teal-400 block text-[11px]">MCA Student & Investigator</span>
              </div>
            </div>

            <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 flex items-start gap-3">
              <Mail className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Official Contact</span>
                <a href="mailto:govindrazbgt2004@gmail.com" className="text-teal-300 hover:underline font-mono font-medium block text-xs">
                  govindrazbgt2004@gmail.com
                </a>
                <span className="text-slate-400 text-[11px]">Academic & Project Inquiry</span>
              </div>
            </div>

            <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 flex items-start gap-3">
              <BookOpen className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Curriculum Project</span>
                <span className="text-white font-semibold">ADBMS Mini Project</span>
                <span className="text-slate-400 block text-[11px]">Advanced DBMS Distributed Engineering</span>
              </div>
            </div>

            <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 flex items-start gap-3">
              <GraduationCap className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Program / Semester</span>
                <span className="text-white font-semibold">MCA Semester - 1</span>
                <span className="text-slate-400 block text-[11px]">Master of Computer Applications</span>
              </div>
            </div>
          </div>

          {/* Covered Architectural Components */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
            <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
              <FileCode className="w-4 h-4 text-teal-400" />
              <span>Scope of Intellectual Property & Deliverables</span>
            </h4>
            <ul className="text-xs text-slate-300 space-y-1.5 list-disc list-inside">
              <li>
                <strong className="text-white">Phase 1 Data Modeling:</strong> 3NF relational schemas, composite primary keys, check constraints, ER diagrams.
              </li>
              <li>
                <strong className="text-white">Phase 2 Distributed Partitioning:</strong> MySQL 8.0 <code className="text-teal-300 font-mono">PARTITION BY RANGE (pincode_prefix)</code> across Delhi NCR, Bengaluru, and Mumbai regional nodes.
              </li>
              <li>
                <strong className="text-white">Phase 3 Analytics & Procs:</strong> Multi-table analytical joins, inventory valuation views, and stored procedures (<code className="text-teal-300 font-mono">sp_calculate_order_subtotal</code>).
              </li>
              <li>
                <strong className="text-white">Phase 4 Concurrency & 2PC:</strong> Atomic Two-Phase Commit distributed transaction coordinator with Write-Ahead Logging (<code className="text-teal-300 font-mono">two_phase_commit_log</code>) and Strict 2PL locking.
              </li>
              <li>
                <strong className="text-white">Full-Stack Application:</strong> Interactive reactive client interface, simulated MySQL CLI runner, real-time prescription compliance audit, and generic substitution finder.
              </li>
            </ul>
          </div>

          {/* Academic License Terms */}
          <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80 text-xs text-slate-400 space-y-1">
            <span className="font-bold text-slate-300 block uppercase tracking-wide text-[10px]">Academic Evaluation & Fair Use Notice</span>
            <p className="leading-relaxed">
              Permission is hereby granted, free of charge, to internal and external academic examiners, faculty members, and evaluation committees to inspect, run, test, and assess this project for the evaluation of MCA Semester-1 Mini Project (ADBMS). Any academic reproduction or quotation must retain the above author copyright declaration.
            </p>
          </div>

          {/* Citation Card */}
          <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-teal-300">Recommended Project Citation:</span>
              <button
                onClick={handleCopyCitation}
                className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-[11px] font-medium transition flex items-center gap-1 cursor-pointer"
              >
                {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? 'Citation Copied!' : 'Copy Citation'}</span>
              </button>
            </div>
            <p className="font-mono text-[11px] text-slate-400 bg-slate-900 p-2.5 rounded border border-slate-800/80 select-all leading-relaxed">
              {academicCitation}
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between shrink-0">
          {onOpenSyllabusLab ? (
            <button
              onClick={() => {
                onClose();
                onOpenSyllabusLab();
              }}
              className="text-xs text-teal-400 hover:underline flex items-center gap-1 cursor-pointer font-medium"
            >
              <Cpu className="w-3.5 h-3.5" />
              <span>Open 26MCD1L211 Practical Syllabus Lab &rarr;</span>
            </button>
          ) : (
            <span className="text-xs text-slate-500">TrueMed ADBMS Project &bull; 2026</span>
          )}

          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-semibold text-xs transition cursor-pointer shadow-sm"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
