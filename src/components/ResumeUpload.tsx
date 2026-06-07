import React, { useState, useRef } from "react";
import { Upload, FileText, CheckCircle, RefreshCcw, Loader2, Sparkles } from "lucide-react";
import { extractTextFromPDF } from "../utils/pdfParser";

interface ResumeUploadProps {
  onParsed: (text: string, parsedInfo: { name?: string; skills?: string[] }) => void;
  onSkip: () => void;
}

export default function ResumeUpload({ onParsed, onSkip }: ResumeUploadProps) {
  const [isDragActive, setIsDragActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fileDetails, setFileDetails] = useState<{ name: string; size: string } | null>(null);
  const [parsedProfile, setParsedProfile] = useState<{ name?: string; skills?: string[] } | null>(null);
  const [extractedRawText, setExtractedRawText] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragActive(true);
    } else if (e.type === "dragleave") {
      setIsDragActive(false);
    }
  };

  const processFile = async (file: File) => {
    if (file.type !== "application/pdf") {
      setError("Please upload a PDF file only.");
      return;
    }

    setLoading(true);
    setError(null);
    setFileDetails({
      name: file.name,
      size: `${(file.size / (1024 * 1024)).toFixed(2)} MB`
    });

    try {
      const result = await extractTextFromPDF(file);
      setExtractedRawText(result.text);
      setParsedProfile(result.info);
    } catch (err: any) {
      console.error(err);
      setError("Failed to extract text from PDF. You can still continue without resume content.");
    } finally {
      setLoading(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      await processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      await processFile(e.target.files[0]);
    }
  };

  const handleConfirm = () => {
    if (extractedRawText && parsedProfile) {
      onParsed(extractedRawText, parsedProfile);
    }
  };

  const handleReset = () => {
    setFileDetails(null);
    setParsedProfile(null);
    setExtractedRawText("");
    setError(null);
  };

  return (
    <div className="saas-card p-6 bg-white border border-slate-200 shadow-sm rounded-lg" id="resume-uploader-container">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
        <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-2 font-sans">
          <FileText className="text-slate-500 w-4.5 h-4.5" />
          Optimized Candidate Resume Context
        </h3>
        <button
          onClick={onSkip}
          className="text-xs text-slate-500 hover:text-slate-800 font-medium transition-colors"
          type="button"
        >
          Skip / Continue with general profile →
        </button>
      </div>

      {!fileDetails && !loading && (
        <div
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-lg p-6 flex flex-col items-center justify-center cursor-pointer transition-all duration-200 ${
            isDragActive
              ? "border-blue-500 bg-blue-50/50 scale-[1.005]"
              : "border-slate-200 hover:border-slate-350 bg-slate-50/50"
          }`}
          id="resume-dropzone"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf"
            className="hidden"
            onChange={handleFileChange}
          />
          <div className="bg-slate-100 p-3 rounded-full mb-3 text-slate-600">
            <Upload className="w-6 h-6" />
          </div>
          <p className="font-semibold text-slate-700 text-xs text-center mb-0.5">
            Drag and drop your resume PDF here
          </p>
          <p className="text-[11px] text-slate-500 text-center">
            or click to select file from local device
          </p>
          <div className="mt-3 flex items-center gap-1.5 px-3 py-1 bg-slate-100 rounded-full border border-slate-200 text-[10px] text-slate-600 font-mono">
            <Sparkles className="w-3 h-3 text-slate-500" />
            Runs local context parsing inside your browser
          </div>
        </div>
      )}

      {loading && (
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-6 mt-1 flex flex-col items-center justify-center">
          <Loader2 className="w-6 h-6 text-blue-600 animate-spin mb-2" />
          <p className="text-xs font-semibold text-slate-700">Parsing CV Context...</p>
          <p className="text-[11px] text-slate-500 mt-0.5">Structuring background parameters with offline PDF.js</p>
        </div>
      )}

      {error && (
        <div className="bg-rose-50 border border-rose-100 rounded-lg p-4 mb-4">
          <p className="text-xs text-rose-700 font-medium">{error}</p>
          <button
            onClick={handleReset}
            className="text-xs text-rose-800 font-bold underline mt-2 flex items-center gap-1 hover:text-rose-950"
          >
            <RefreshCcw className="w-3 h-3" /> Retry document upload
          </button>
        </div>
      )}

      {fileDetails && parsedProfile && !loading && (
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-4">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-emerald-50 text-emerald-700 p-2 rounded-lg border border-emerald-100">
                <CheckCircle className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-800 truncate max-w-[240px]">
                  {fileDetails.name}
                </p>
                <p className="text-[10px] text-slate-500 font-mono">{fileDetails.size}</p>
              </div>
            </div>
            <button
              onClick={handleReset}
              className="text-slate-400 hover:text-rose-600 p-1 rounded-md hover:bg-slate-100 transition-colors"
              title="Remove File"
              type="button"
            >
              <RefreshCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="border-t border-slate-200 pt-3 space-y-3">
            <div>
              <p className="text-[10px] text-slate-500 uppercase tracking-wider font-mono font-bold">Identified Candidate Name</p>
              <p className="text-xs font-semibold text-slate-800 font-sans mt-0.5">
                {parsedProfile.name || "Unknown Candidate"}
              </p>
            </div>

            <div>
              <p className="text-[10px] text-slate-500 uppercase tracking-wider font-mono font-bold">Recognized Skills & Taxonomy</p>
              <div className="flex flex-wrap gap-1.5 mt-1.5 animate-fade-in">
                {parsedProfile.skills && parsedProfile.skills.length > 0 ? (
                  parsedProfile.skills.slice(0, 10).map((skill, idx) => (
                    <span
                      key={idx}
                      className="text-[9px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded border border-slate-200 uppercase font-mono font-medium"
                    >
                      {skill}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-500 italic">Continuous search tags matched</span>
                )}
              </div>
            </div>
          </div>

          <button
            onClick={handleConfirm}
            className="w-full bg-slate-900 border border-slate-800 text-white rounded-lg py-2 text-xs font-medium hover:bg-slate-800 transition-all cursor-pointer flex items-center justify-center gap-1.5"
            type="button"
          >
            Confirm and Inject Resume Context
          </button>
        </div>
      )}
    </div>
  );
}
