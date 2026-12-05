import React from 'react';
import checklistConfigRaw from '../config/passportChecklist.json';
import { getChecklistForType } from './PassportFormPanel';
import type { PassportChecklistConfig, PassportFormData } from '../types/passport';

const checklistConfig = checklistConfigRaw as PassportChecklistConfig;

interface PrintSheetProps {
  form: PassportFormData;
  checkedDocs: Record<string, boolean>;
  simulatedDossierId: string;
}

export function PrintSheet({
  form,
  checkedDocs,
  simulatedDossierId,
}: PrintSheetProps) {
  const items = getChecklistForType(form.requestType);
  const isRenewal = form.requestType === 'renewal';

  return (
    <div className="hidden print-only p-4 text-slate-900">
      <div className="border-b-2 border-slate-900 pb-3 mb-5 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold">
            Wathiq Passeport DZ — Summary &amp; Document Checklist
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            Reference: {simulatedDossierId} · {checklistConfig.simulatedProcessingNote}
          </p>
        </div>
        <div className="text-xs font-bold border border-slate-900 px-2.5 py-1 max-w-[260px]">
          <div>{checklistConfig.label}</div>
          {isRenewal && (
            <div className="mt-1">{checklistConfig.renewalNotice}</div>
          )}
        </div>
      </div>

      <h2 className="text-sm font-bold uppercase tracking-wide text-slate-700 mb-2">
        1. Application Summary
      </h2>
      <table className="w-full text-sm border border-slate-300 mb-6">
        <tbody>
          <tr className="border-b border-slate-200">
            <th className="text-left p-2.5 bg-slate-50 w-1/3 font-semibold">
              Full Name / الاسم الكامل
            </th>
            <td className="p-2.5" dir="auto">
              {form.fullName}
            </td>
          </tr>
          <tr className="border-b border-slate-200">
            <th className="text-left p-2.5 bg-slate-50 font-semibold">
              Birth Date / تاريخ الميلاد
            </th>
            <td className="p-2.5 font-mono-tabular">{form.birthDate}</td>
          </tr>
          <tr className="border-b border-slate-200">
            <th className="text-left p-2.5 bg-slate-50 font-semibold">
              Wilaya / الولاية
            </th>
            <td className="p-2.5" dir="auto">
              {form.wilaya}
            </td>
          </tr>
          <tr>
            <th className="text-left p-2.5 bg-slate-50 font-semibold">
              Request Type / نوع الطلب
            </th>
            <td className="p-2.5">
              {form.requestType === 'first'
                ? 'First Passport (Première demande · أول مرة)'
                : 'Renewal (Renouvellement · تجديد)'}
            </td>
          </tr>
        </tbody>
      </table>

      <h2 className="text-sm font-bold uppercase tracking-wide text-slate-700 mb-1">
        2. Document Checklist
      </h2>
      <p className="text-xs font-semibold text-slate-700 mb-1">
        {checklistConfig.label}
      </p>
      {isRenewal && (
        <p className="text-xs font-semibold text-slate-800 mb-2">
          {checklistConfig.renewalNotice}
        </p>
      )}

      <ul className="space-y-2 text-sm mt-2">
        {items.map((item) => (
          <li
            key={item.id}
            className="flex items-start gap-2.5 border-b border-slate-200 pb-2"
          >
            <span className="font-mono-tabular text-xs mt-0.5">
              {checkedDocs[item.id] ? '[X]' : '[ ]'}
            </span>
            <div className="flex-1">
              <div className="font-medium">{item.title}</div>
              <div dir="rtl" className="text-xs text-slate-700">
                {item.titleAr}
              </div>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-5 pt-3 border-t border-slate-300 text-xs text-slate-700 space-y-1">
        {checklistConfig.officialLinks.map((link) => (
          <div key={link.id}>
            <span className="font-semibold">{link.label}:</span> {link.url}
          </div>
        ))}
      </div>

      <p className="mt-4 pt-3 border-t border-slate-200 text-xs text-slate-600">
        {checklistConfig.label}
        {isRenewal ? ` — ${checklistConfig.renewalNotice}` : ''} —{' '}
        {checklistConfig.noteAr}
      </p>
    </div>
  );
}
