import React from 'react';
import { Check, Printer, FileCheck2, Info, ExternalLink } from 'lucide-react';
import checklistConfigRaw from '../config/passportChecklist.json';
import type {
  ChecklistItemConfig,
  FormFieldKey,
  PassportChecklistConfig,
  PassportFormData,
  RequestType,
} from '../types/passport';

const checklistConfig = checklistConfigRaw as PassportChecklistConfig;

interface PassportFormPanelProps {
  form: PassportFormData;
  highlightedFields: Record<FormFieldKey, boolean>;
  checkedDocs: Record<string, boolean>;
  simulatedDossierId: string;
  onFieldChange: (field: FormFieldKey, value: string) => void;
  onToggleDoc: (docId: string) => void;
  onPrint: () => void;
}

export function getChecklistForType(requestType: RequestType): ChecklistItemConfig[] {
  if (!requestType) return [];
  return checklistConfig.documents;
}

export function PassportFormPanel({
  form,
  highlightedFields,
  checkedDocs,
  simulatedDossierId,
  onFieldChange,
  onToggleDoc,
  onPrint,
}: PassportFormPanelProps) {
  const filledCount = [
    form.fullName,
    form.birthDate,
    form.wilaya,
    form.requestType,
  ].filter(Boolean).length;
  const isComplete = filledCount === 4;
  const checklistItems = getChecklistForType(form.requestType);
  const isRenewal = form.requestType === 'renewal';

  const fieldWrapperClass = (field: FormFieldKey) => {
    const isHighlighted = highlightedFields[field];
    const isFilled = Boolean(form[field]);
    return `p-3.5 rounded-xl border transition-colors duration-200 ${
      isHighlighted
        ? 'border-emerald-600 ring-2 ring-emerald-500/20 animate-field-highlight'
        : isFilled
        ? 'border-emerald-200 bg-white'
        : 'border-slate-200 bg-slate-50/60'
    }`;
  };

  return (
    <section
      aria-label="Passport Form and Checklist"
      className="flex flex-col bg-white border border-slate-200 rounded-2xl overflow-hidden lg:min-h-[560px]"
    >
      {/* Form Header */}
      <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Demande de Passeport
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Auto-filled as you chat · You can also edit directly
          </p>
        </div>
        <div className="text-xs font-medium text-slate-600 font-mono-tabular whitespace-nowrap shrink-0">
          {filledCount} / 4 fields
        </div>
      </div>

      {/* Progress Bar */}
      <div className="h-1 w-full bg-slate-100">
        <div
          className="h-full bg-emerald-700 transition-all duration-300"
          style={{ width: `${(filledCount / 4) * 100}%` }}
        />
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        {/* Field 1: Full Name */}
        <div className={fieldWrapperClass('fullName')}>
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <label
              htmlFor="field-fullName"
              className="text-xs font-semibold text-slate-700"
            >
              Full Name · الاسم الكامل
            </label>
            {highlightedFields.fullName && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                <Check className="w-3.5 h-3.5" />
                Updated
              </span>
            )}
          </div>
          <input
            id="field-fullName"
            type="text"
            dir="auto"
            value={form.fullName}
            onChange={(e) => onFieldChange('fullName', e.target.value)}
            placeholder="Waiting from chat..."
            className="w-full min-h-[44px] px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
          />
        </div>

        {/* Field 2: Birth Date */}
        <div className={fieldWrapperClass('birthDate')}>
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <label
              htmlFor="field-birthDate"
              className="text-xs font-semibold text-slate-700"
            >
              Birth Date · تاريخ الميلاد
            </label>
            {highlightedFields.birthDate && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                <Check className="w-3.5 h-3.5" />
                Updated
              </span>
            )}
          </div>
          <input
            id="field-birthDate"
            type="text"
            value={form.birthDate}
            onChange={(e) => onFieldChange('birthDate', e.target.value)}
            placeholder="DD/MM/YYYY"
            className="w-full min-h-[44px] px-3 py-2 text-sm font-mono-tabular bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
          />
        </div>

        {/* Field 3: Wilaya */}
        <div className={fieldWrapperClass('wilaya')}>
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <label
              htmlFor="field-wilaya"
              className="text-xs font-semibold text-slate-700"
            >
              Wilaya · الولاية
            </label>
            {highlightedFields.wilaya && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                <Check className="w-3.5 h-3.5" />
                Updated
              </span>
            )}
          </div>
          <input
            id="field-wilaya"
            type="text"
            dir="auto"
            value={form.wilaya}
            onChange={(e) => onFieldChange('wilaya', e.target.value)}
            placeholder="e.g. 16 - Alger"
            className="w-full min-h-[44px] px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
          />
        </div>

        {/* Field 4: Request Type */}
        <div className={fieldWrapperClass('requestType')}>
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-xs font-semibold text-slate-700">
              Request Type · نوع الطلب
            </span>
            {highlightedFields.requestType && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                <Check className="w-3.5 h-3.5" />
                Updated
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="Request Type">
            <button
              type="button"
              onClick={() => onFieldChange('requestType', 'first')}
              className={`min-h-[44px] px-3 py-2 rounded-lg text-xs sm:text-sm font-medium border transition-colors cursor-pointer ${
                form.requestType === 'first'
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              First Passport · أول مرة
            </button>
            <button
              type="button"
              onClick={() => onFieldChange('requestType', 'renewal')}
              className={`min-h-[44px] px-3 py-2 rounded-lg text-xs sm:text-sm font-medium border transition-colors cursor-pointer ${
                form.requestType === 'renewal'
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              Renewal · تجديد
            </button>
          </div>
        </div>

        {/* Completion Section: Summary + Editable Checklist + Print */}
        {isComplete && (
          <div id="passport-summary-section" className="pt-4 border-t border-slate-200 space-y-5">
            {/* Summary */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <FileCheck2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <h3 className="text-sm font-semibold text-slate-900">
                    Summary · ملخص الطلب
                  </h3>
                </div>
                <span className="text-xs font-mono-tabular text-slate-500">
                  {simulatedDossierId}
                </span>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 text-sm py-3 border-y border-slate-100">
                <div>
                  <dt className="text-xs text-slate-500">Full Name</dt>
                  <dd dir="auto" className="font-medium text-slate-900 mt-0.5">
                    {form.fullName}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Birth Date</dt>
                  <dd className="font-medium font-mono-tabular text-slate-900 mt-0.5">
                    {form.birthDate}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Wilaya</dt>
                  <dd dir="auto" className="font-medium text-slate-900 mt-0.5">
                    {form.wilaya}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Request Type</dt>
                  <dd className="font-medium text-slate-900 mt-0.5">
                    {form.requestType === 'first'
                      ? 'First Passport (Première demande)'
                      : 'Renewal (Renouvellement)'}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Document Checklist from Editable Config */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-slate-900">
                Document Checklist
              </h3>

              <div className="flex items-start gap-2 text-xs text-amber-950 bg-amber-50 border border-amber-200 rounded-lg p-3">
                <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-semibold">{checklistConfig.label}</p>
                  {isRenewal && (
                    <p className="font-semibold text-amber-900">
                      {checklistConfig.renewalNotice}
                    </p>
                  )}
                  <p dir="rtl" className="text-amber-900/90">
                    {checklistConfig.noteAr}
                  </p>
                  <p className="text-amber-800/80 font-mono-tabular">
                    Config: src/config/passportChecklist.json
                  </p>
                </div>
              </div>

              <ul className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                {checklistItems.map((item) => {
                  const checked = Boolean(checkedDocs[item.id]);
                  return (
                    <li key={item.id}>
                      <label className="flex items-start gap-3 p-3 min-h-[44px] hover:bg-slate-50 cursor-pointer transition-colors">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => onToggleDoc(item.id)}
                          className="mt-1 h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600 shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-slate-900">
                            {item.title}
                          </div>
                          <div dir="rtl" className="text-xs text-slate-600 mt-0.5">
                            {item.titleAr}
                          </div>
                        </div>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Print Action */}
            <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-slate-500">
                {checklistConfig.simulatedProcessingNote}
              </p>
              <button
                type="button"
                onClick={onPrint}
                className="min-h-[44px] px-5 py-2.5 bg-slate-900 text-white text-sm font-medium rounded-xl hover:bg-slate-800 transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Print Checklist
              </button>
            </div>
          </div>
        )}

        {/* Official Passport Links */}
        <div className="pt-3 border-t border-slate-200 space-y-2">
          <p className="text-xs font-semibold text-slate-700">
            Official Passport Links
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {checklistConfig.officialLinks.map((link) => (
              <a
                key={link.id}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-3.5 py-2 text-xs font-medium text-emerald-800 bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 rounded-xl transition-colors inline-flex items-center justify-between gap-2"
              >
                <span className="truncate">{link.label}</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0 text-emerald-700" />
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
