"use client";

import { use, useEffect, useState } from "react";
import {
  CustomerInvoice,
  getCustomerInvoiceByIdFromStorage,
} from "@/lib/firebase";
import PrintableInvoice from "@/app/components/PrintableInvoice";
import { generateAndDownloadInvoicePdf } from "@/lib/invoicePdf";
import { Download, Loader2, Printer, Receipt, AlertCircle } from "lucide-react";

export default function PublicCustomerInvoicePage({
  params,
}: {
  params: Promise<{ invoiceid: string }>;
}) {
  const resolvedParams = use(params);
  const invoiceId = decodeURIComponent(resolvedParams.invoiceid);

  const [invoice, setInvoice] = useState<CustomerInvoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadInvoice() {
      setLoading(true);
      try {
        const found = await getCustomerInvoiceByIdFromStorage(invoiceId);
        if (active) {
          setInvoice(found);
        }
      } catch (err) {
        console.error("Failed to load invoice:", err);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    loadInvoice();
    return () => {
      active = false;
    };
  }, [invoiceId]);

  const handleDownloadPdf = async () => {
    if (!invoice || downloading) return;
    const targetEl = document.getElementById("printable-invoice");
    if (!targetEl) return;

    setDownloading(true);
    try {
      await generateAndDownloadInvoicePdf(invoice, targetEl);
    } catch (err: any) {
      console.error("Failed to download invoice PDF:", err);
      alert(`Error downloading PDF: ${err?.message || err}`);
    } finally {
      setDownloading(false);
    }
  };

  const handlePrint = () => {
    if (!invoice) return;
    const origTitle = document.title;
    const rawName =
      invoice.customerDetails?.businessName ||
      invoice.customerDetails?.name ||
      "Client";
    const cleanName = rawName.replace(/\s+/g, "");
    document.title = `${cleanName}-${invoice.invoiceNumber}`;
    window.print();
    setTimeout(() => {
      document.title = origTitle;
    }, 500);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-center p-6">
        <Loader2 className="w-7 h-7 animate-spin text-[#0B4FBA] mb-3" />
        <p className="text-xs font-medium text-slate-600">Loading invoice...</p>
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-center p-6 text-center">
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-8 max-w-md w-full">
          <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-3">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h1 className="text-base font-bold text-gray-900">Invoice Not Found</h1>
          <p className="text-xs text-gray-500 mt-1.5">
            The requested invoice could not be found or may have been removed.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 py-6 px-4 print:bg-white print:p-0">
      {/* Top Action Bar (Hidden in Print) */}
      <div className="max-w-[210mm] mx-auto mb-4 bg-white border border-gray-200 rounded-xl shadow-sm px-4 py-3 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex items-center space-x-2.5">
          <div className="p-1.5 bg-blue-50 text-[#0B4FBA] rounded-lg">
            <Receipt className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-sm font-bold text-gray-900">
                Invoice #{invoice.invoiceNumber}
              </span>
              <span
                className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                  invoice.status === "Paid"
                    ? "bg-emerald-100 text-emerald-700"
                    : invoice.status === "Overdue"
                    ? "bg-rose-100 text-rose-700"
                    : "bg-amber-100 text-amber-700"
                }`}
              >
                {invoice.status}
              </span>
            </div>
            <p className="text-[11px] text-gray-500">
              {invoice.customerDetails.businessName || invoice.customerDetails.name}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={downloading}
            className="px-3.5 py-1.5 bg-[#0B4FBA] hover:bg-[#083c8d] text-white text-xs font-semibold rounded-lg flex items-center space-x-1.5 transition shadow-xs disabled:opacity-60"
          >
            {downloading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Downloading...</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5" />
                <span>Download PDF</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="px-3.5 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-semibold rounded-lg flex items-center space-x-1.5 transition"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print</span>
          </button>
        </div>
      </div>

      {/* A4 Invoice Sheet */}
      <div className="overflow-x-auto pb-6 print:overflow-visible print:pb-0">
        <div className="w-[210mm] min-h-[297mm] mx-auto bg-white shadow-lg border border-gray-200 flex flex-col print:w-full print:min-h-0 print:shadow-none print:border-none">
          <PrintableInvoice invoice={invoice} id="printable-invoice" />
        </div>
      </div>
    </div>
  );
}
