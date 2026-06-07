import React from "react";
import { AlertTriangle, Info, X } from "lucide-react";

interface CustomDialogProps {
  isOpen: boolean;
  type?: "alert" | "confirm";
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel?: () => void;
}

export default function CustomDialog({
  isOpen,
  type = "confirm",
  title,
  message,
  confirmText = "Continue",
  cancelText = "Cancel",
  onConfirm,
  onCancel
}: CustomDialogProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4" id="custom-dialog-backdrop">
      {/* Backdrop overlay blur */}
      <div 
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity duration-300"
        onClick={type === "confirm" ? onCancel : onConfirm}
      />

      {/* Modal Card container */}
      <div 
        className="relative bg-white rounded-xl border border-slate-200 shadow-2xl p-6 max-w-sm w-full space-y-4 animate-fade-in transform transition-all duration-300"
        id="custom-dialog-panel"
      >
        <div className="flex items-start gap-3.5">
          {/* Status icon based on type */}
          <div className={`p-2.5 rounded-lg shrink-0 ${
            type === "confirm" 
              ? "bg-rose-50 text-rose-600 border border-rose-100" 
              : "bg-blue-50 text-blue-600 border border-blue-100"
          }`}>
            {type === "confirm" ? (
              <AlertTriangle className="w-5 h-5" />
            ) : (
              <Info className="w-5 h-5" />
            )}
          </div>

          <div className="space-y-1.5 flex-1 select-none text-left">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-tight font-sans">
              {title}
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed font-sans">
              {message}
            </p>
          </div>

          {/* Close button icon */}
          <button
            onClick={type === "confirm" ? onCancel : onConfirm}
            className="p-1 rounded-md text-slate-400 hover:text-slate-600 transition-colors hover:bg-slate-50"
            type="button"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Dynamic footer buttons */}
        <div className="flex items-center justify-end gap-2 pt-1">
          {type === "confirm" && onCancel && (
            <button
              onClick={onCancel}
              className="px-3.5 py-1.5 rounded-md border border-slate-200 bg-white text-slate-600 hover:text-slate-800 hover:bg-slate-50 text-xs font-semibold cursor-pointer transition-colors font-sans"
              type="button"
            >
              {cancelText}
            </button>
          )}
          <button
            onClick={onConfirm}
            className={`px-3.5 py-1.5 rounded-md text-white text-xs font-semibold cursor-pointer transition-colors font-sans border ${
              type === "confirm"
                ? "bg-rose-600 hover:bg-rose-700 border-rose-600"
                : "bg-slate-900 hover:bg-slate-800 border-slate-800"
            }`}
            type="button"
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
