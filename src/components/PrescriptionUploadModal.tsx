import React, { useState } from 'react';
import { Prescription, Medicine } from '../types';
import { DEMO_PRESCRIPTIONS } from '../data/medicinesData';
import { 
  X, 
  UploadCloud, 
  FileText, 
  CheckCircle2, 
  Sparkles, 
  UserCheck, 
  Plus, 
  ShoppingBag,
  ArrowRight
} from 'lucide-react';

interface PrescriptionUploadModalProps {
  onClose: () => void;
  onPrescriptionVerified: (prescription: Prescription) => void;
  availableMedicines: Medicine[];
  onAddPrescribedToCart: (medicines: Medicine[]) => void;
}

export const PrescriptionUploadModal: React.FC<PrescriptionUploadModalProps> = ({
  onClose,
  onPrescriptionVerified,
  availableMedicines,
  onAddPrescribedToCart,
}) => {
  const [patientName, setPatientName] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [activePrescription, setActivePrescription] = useState<Prescription | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      simulateOcrProcessing(file.name, patientName || 'Govind Kumar');
    }
  };

  const simulateOcrProcessing = (fileName: string, patient: string) => {
    setIsProcessing(true);
    setTimeout(() => {
      const newRx: Prescription = {
        id: `RX-2026-${Math.floor(100 + Math.random() * 900)}`,
        patient_name: patient || 'Govind Kumar',
        doctor_name: 'Dr. Aris Thorne, MD (Senior Cardiologist)',
        doctor_reg_no: 'MCI-REG-89412',
        file_name: fileName,
        uploaded_at: new Date().toLocaleDateString() + ' ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        status: 'VERIFIED',
        extracted_medicines: ['Telma 40', 'Atorva 20', 'Glycomet 500 SR'],
        notes: 'Verified by TrueMed Chief Pharmacist. Dosing aligned with clinical records.',
      };
      setActivePrescription(newRx);
      setIsProcessing(false);
      onPrescriptionVerified(newRx);
    }, 1200);
  };

  const handleLoadSample = (sample: Prescription) => {
    setIsProcessing(true);
    setTimeout(() => {
      setActivePrescription(sample);
      setIsProcessing(false);
      onPrescriptionVerified(sample);
    }, 600);
  };

  // Find matched medicines in system
  const matchedMedicines = activePrescription 
    ? availableMedicines.filter(m => activePrescription.extracted_medicines.includes(m.name))
    : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-8">
        {/* Header */}
        <div className="bg-gradient-to-r from-teal-900 to-slate-900 p-6 text-white relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-slate-300 hover:text-white p-1 rounded-full bg-slate-800/80 hover:bg-slate-700 transition"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-500/20 text-teal-300 text-xs font-semibold mb-2 border border-teal-500/30">
            <FileText className="w-3.5 h-3.5" />
            <span>Regulatory Prescription Compliance &bull; TrueMed Rx</span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight">Upload Doctor Prescription</h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Our intelligent OCR parser reads drug names and matches with in-stock batches verified by pharmacists.
          </p>
        </div>

        <div className="p-6 space-y-6">
          {/* Quick Demo Pre-Loaders */}
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
            <div className="text-xs font-bold text-slate-600 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-teal-600" />
              <span>Instant ADBMS Demo: Load Sample Verified Prescription</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {DEMO_PRESCRIPTIONS.map(rx => (
                <button
                  key={rx.id}
                  onClick={() => handleLoadSample(rx)}
                  className="p-3 text-left bg-white hover:bg-teal-50/60 rounded-xl border border-slate-200 hover:border-teal-400 transition cursor-pointer group"
                >
                  <div className="text-xs font-bold text-slate-900 group-hover:text-teal-700 flex items-center justify-between">
                    <span>{rx.patient_name}</span>
                    <span className="text-[10px] bg-teal-100 text-teal-800 px-1.5 py-0.5 rounded font-mono">
                      {rx.id}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{rx.doctor_name}</div>
                  <div className="text-[10px] text-emerald-700 font-medium mt-1">
                    {rx.extracted_medicines.join(', ')}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Upload Area */}
          {!activePrescription && (
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1">
                  Patient Name
                </label>
                <input
                  type="text"
                  value={patientName}
                  onChange={e => setPatientName(e.target.value)}
                  placeholder="e.g. Govind Kumar"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-hidden focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="border-2 border-dashed border-slate-300 hover:border-teal-500 rounded-2xl p-8 text-center bg-slate-50/50 transition">
                <input
                  id="rx-file-input"
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <label htmlFor="rx-file-input" className="cursor-pointer flex flex-col items-center">
                  <div className="w-12 h-12 rounded-full bg-teal-50 text-teal-600 flex items-center justify-center mb-3">
                    <UploadCloud className="w-6 h-6" />
                  </div>
                  <span className="text-sm font-bold text-slate-800">
                    Click to browse or drag & drop prescription
                  </span>
                  <span className="text-xs text-slate-400 mt-1">
                    Supports JPG, PNG, WEBP, or PDF (Max 15MB)
                  </span>
                </label>
              </div>
            </div>
          )}

          {/* Loading Animation during OCR */}
          {isProcessing && (
            <div className="p-8 text-center space-y-3 bg-teal-50/50 rounded-2xl border border-teal-100">
              <div className="w-10 h-10 border-4 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto" />
              <div className="text-sm font-bold text-teal-900">
                Parsing Prescription & Matching Active Pharmacological Salts...
              </div>
              <div className="text-xs text-teal-700">
                Digitizing doctor registration & querying inventory shards
              </div>
            </div>
          )}

          {/* Verified Prescription Result View */}
          {activePrescription && !isProcessing && (
            <div className="p-5 rounded-2xl bg-emerald-50/70 border border-emerald-300 space-y-4">
              <div className="flex items-center justify-between border-b border-emerald-200/80 pb-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-emerald-950 flex items-center gap-1.5">
                      Prescription Digitally Verified
                      <span className="text-[10px] bg-emerald-200 text-emerald-800 font-mono px-2 py-0.5 rounded-full">
                        {activePrescription.id}
                      </span>
                    </h3>
                    <div className="text-xs text-emerald-800 font-medium">
                      Issued by {activePrescription.doctor_name} ({activePrescription.doctor_reg_no})
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => setActivePrescription(null)}
                  className="text-xs text-slate-500 hover:text-slate-800 underline cursor-pointer"
                >
                  Upload New
                </button>
              </div>

              {/* Extracted Medicines List */}
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-900 block mb-2">
                  Recognized Medications ({matchedMedicines.length} in-stock):
                </span>
                <div className="space-y-2">
                  {matchedMedicines.map(med => (
                    <div
                      key={med.id}
                      className="p-3 bg-white rounded-xl border border-emerald-200 flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2.5">
                        <img src={med.image_url} alt={med.name} className="w-9 h-9 rounded-lg object-cover" />
                        <div>
                          <div className="text-xs font-bold text-slate-900">{med.name}</div>
                          <div className="text-[11px] text-slate-500">{med.generic_name} • {med.strength}</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs font-bold text-slate-900">₹{med.price}</div>
                        <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded font-mono">
                          Batch: {med.batch_no}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Add to Cart CTA */}
              <button
                onClick={() => {
                  onAddPrescribedToCart(matchedMedicines);
                  onClose();
                }}
                className="w-full py-3 px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm shadow-md shadow-teal-600/20 transition cursor-pointer flex items-center justify-center gap-2"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Add Prescribed Medicines to Cart ({matchedMedicines.length} items)</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
