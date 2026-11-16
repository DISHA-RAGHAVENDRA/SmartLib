import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Camera,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  BookOpen,
  ArrowRight,
  Sparkles,
  MapPin
} from 'lucide-react';
import { Book } from '../types';

interface QRScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  books: Book[];
  onBookScanned: (book: Book, action: 'issue' | 'return' | 'view') => void;
}

export const QRScannerModal: React.FC<QRScannerModalProps> = ({
  isOpen,
  onClose,
  books,
  onBookScanned,
}) => {
  const [activeTab, setActiveTab] = useState<'camera' | 'demo'>('camera');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [detectedBook, setDetectedBook] = useState<Book | null>(null);
  const [manualCode, setManualCode] = useState('');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Initialize camera stream
  useEffect(() => {
    if (isOpen && activeTab === 'camera') {
      startCamera();
    } else {
      stopCamera();
    }

    return () => {
      stopCamera();
    };
  }, [isOpen, activeTab]);

  const startCamera = async () => {
    setCameraError(null);
    setIsScanning(true);
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      } else {
        setCameraError('Camera API not accessible in this environment. Use quick demo scan below.');
      }
    } catch (err: any) {
      console.warn('Camera access error:', err);
      setCameraError('Camera access unavailable or declined. Please select a book from the quick demo scanner.');
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsScanning(false);
  };

  const handleSimulateScan = (book: Book) => {
    setDetectedBook(book);
  };

  const handleManualSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    const query = manualCode.trim().toLowerCase();
    const found = books.find(
      b => b.id.toLowerCase() === query || b.isbn.toLowerCase().includes(query) || b.title.toLowerCase().includes(query)
    );
    if (found) {
      setDetectedBook(found);
    } else {
      alert('No book found matching that ISBN or code.');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6">
      <div className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="p-5 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white">
              <Camera className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">SmartLib QR Scanner</h3>
              <p className="text-xs text-slate-500">Scan book bar code to Issue, Return or Locate</p>
            </div>
          </div>
          <button
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher: Live Camera vs One-Click Demo Scanner */}
        <div className="px-5 pt-3 flex gap-2 border-b border-slate-100">
          <button
            onClick={() => setActiveTab('camera')}
            className={`pb-2 text-xs font-semibold border-b-2 transition-colors ${
              activeTab === 'camera'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Live Camera Lens
          </button>
          <button
            onClick={() => setActiveTab('demo')}
            className={`pb-2 text-xs font-semibold border-b-2 transition-colors ${
              activeTab === 'demo'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Instant Demo Books Scanner
          </button>
        </div>

        <div className="p-5">
          {activeTab === 'camera' ? (
            <div className="space-y-4">
              {/* Camera Viewfinder Box */}
              <div className="relative aspect-video bg-slate-900 rounded-2xl overflow-hidden flex items-center justify-center border border-slate-800">
                {cameraError ? (
                  <div className="p-6 text-center text-slate-300 space-y-2">
                    <AlertCircle className="w-8 h-8 mx-auto text-amber-400" />
                    <p className="text-xs">{cameraError}</p>
                    <button
                      onClick={() => setActiveTab('demo')}
                      className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold shadow-sm"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Switch to One-Click Demo Scanner
                    </button>
                  </div>
                ) : (
                  <>
                    <video
                      ref={videoRef}
                      className="w-full h-full object-cover"
                      playsInline
                      muted
                    />
                    {/* Viewfinder Target Graphic */}
                    <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                      <div className="w-48 h-48 border-2 border-blue-400 rounded-xl relative">
                        <div className="absolute -top-1 -left-1 w-4 h-4 border-t-4 border-l-4 border-blue-500 rounded-tl"></div>
                        <div className="absolute -top-1 -right-1 w-4 h-4 border-t-4 border-r-4 border-blue-500 rounded-tr"></div>
                        <div className="absolute -bottom-1 -left-1 w-4 h-4 border-b-4 border-l-4 border-blue-500 rounded-bl"></div>
                        <div className="absolute -bottom-1 -right-1 w-4 h-4 border-b-4 border-r-4 border-blue-500 rounded-br"></div>
                        <div className="w-full h-0.5 bg-blue-400/80 absolute top-1/2 animate-pulse shadow-sm shadow-blue-400"></div>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Quick simulation bar if using camera view */}
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <p className="text-xs font-semibold text-slate-700 mb-2">
                  Tip: Point physical QR or quickly test with sample books:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {books.slice(0, 4).map(b => (
                    <button
                      key={b.id}
                      onClick={() => handleSimulateScan(b)}
                      className="text-[11px] px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 hover:border-blue-500 hover:text-blue-600 transition-colors truncate max-w-[200px]"
                    >
                      {b.title}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Manual ISBN / Code input */}
              <form onSubmit={handleManualSearch} className="flex gap-2">
                <input
                  type="text"
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value)}
                  placeholder="Enter ISBN (e.g. 978-0132350884) or title..."
                  className="flex-1 text-xs px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold hover:bg-slate-800"
                >
                  Lookup
                </button>
              </form>

              {/* Instant Tap Book to Scan */}
              <div>
                <p className="text-xs font-bold text-slate-700 mb-2">
                  Select any book below to simulate camera detection:
                </p>
                <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl">
                  {books.map(b => (
                    <div
                      key={b.id}
                      onClick={() => handleSimulateScan(b)}
                      className="p-2.5 flex items-center justify-between hover:bg-blue-50/60 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <img src={b.coverUrl} alt={b.title} className="w-9 h-12 rounded object-cover shadow-xs" />
                        <div>
                          <p className="text-xs font-bold text-slate-800 line-clamp-1">{b.title}</p>
                          <p className="text-[10px] text-slate-500">{b.isbn} • Shelf: {b.shelfLocation}</p>
                        </div>
                      </div>
                      <span className="text-[11px] font-semibold text-blue-600 bg-blue-50 px-2 py-1 rounded-md">
                        Scan This
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Detected Book Card & Action Bar */}
          {detectedBook && (
            <div className="mt-5 p-4 rounded-2xl bg-gradient-to-r from-blue-50 via-indigo-50/50 to-blue-50 border-2 border-blue-400/60 shadow-lg animate-in slide-in-from-bottom-2 duration-150">
              <div className="flex items-start gap-3.5">
                <img
                  src={detectedBook.coverUrl}
                  alt={detectedBook.title}
                  className="w-14 h-20 rounded-xl object-cover shadow-md border border-white"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-1.5 text-emerald-700 text-xs font-bold">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" /> QR Code Scanned & Matched!
                  </div>
                  <h4 className="font-extrabold text-sm text-slate-900 mt-1 line-clamp-1">
                    {detectedBook.title}
                  </h4>
                  <p className="text-xs text-slate-600">by {detectedBook.author}</p>
                  <p className="text-[11px] font-mono text-slate-500 mt-1 flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-amber-500" />
                    Shelf: {detectedBook.shelfLocation} • Available: {detectedBook.availableCopies}/{detectedBook.totalCopies}
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-4 pt-3 border-t border-blue-200/80 flex items-center gap-2">
                <button
                  onClick={() => {
                    onBookScanned(detectedBook, 'issue');
                    stopCamera();
                    onClose();
                  }}
                  disabled={detectedBook.availableCopies <= 0}
                  className="flex-1 py-2 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm disabled:opacity-50 transition-all"
                >
                  {detectedBook.availableCopies > 0 ? 'Scan to Issue (Borrow)' : 'No Copies (Reserve)'}
                </button>
                <button
                  onClick={() => {
                    onBookScanned(detectedBook, 'return');
                    stopCamera();
                    onClose();
                  }}
                  className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-all"
                >
                  Scan to Return
                </button>
                <button
                  onClick={() => {
                    onBookScanned(detectedBook, 'view');
                    stopCamera();
                    onClose();
                  }}
                  className="py-2 px-3 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold"
                >
                  Details
                </button>
              </div>
            </div>
          )}

        </div>

      </div>
    </div>
  );
};
