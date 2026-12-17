'use client';

import { useEffect, useState, useRef } from 'react';
import { databases, storage, ID, APPWRITE_CONFIG } from '@/lib/appwrite';

interface Paper {
  $id: string;
  subject: string;
  semester: string;
  fileId: string;
  $createdAt: string;
}

export default function Home() {
  const [papers, setPapers] = useState<Paper[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [subject, setSubject] = useState('');
  const [semester, setSemester] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch all papers from Appwrite
  const fetchPapers = async () => {
    try {
      setFetching(true);
      const res = await databases.listDocuments(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.tableId
      );
      setPapers(res.documents as unknown as Paper[]);
    } catch (error) {
      console.error('Error fetching papers:', error);
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => {
    fetchPapers();
  }, []);

  // Upload PDF to Storage, then save metadata + fileId to Database
  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !subject.trim() || !semester.trim()) {
      setMessage({ text: 'Please fill in Subject, Semester, and select a PDF file.', type: 'error' });
      return;
    }

    try {
      setLoading(true);
      setMessage({ text: 'Uploading PDF to Appwrite...', type: 'info' });

      const uploadedFile = await storage.createFile(
        APPWRITE_CONFIG.bucketId,
        ID.unique(),
        file
      );

      await databases.createDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.tableId,
        ID.unique(),
        {
          subject: subject.trim(),
          semester: semester.trim(),
          fileId: uploadedFile.$id,
        }
      );

      setMessage({ text: 'Paper uploaded successfully!', type: 'success' });
      setSubject('');
      setSemester('');
      setFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      await fetchPapers();
    } catch (error: unknown) {
      console.error('Upload error:', error);
      const errMsg = error instanceof Error ? error.message : 'Upload failed.';
      setMessage({ text: `Error: ${errMsg}`, type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  // Unique subjects with counts
  const subjects = ['All', ...Array.from(new Set(papers.map((p) => p.subject)))];

  const getCountForSubject = (sub: string) =>
    sub === 'All' ? papers.length : papers.filter((p) => p.subject === sub).length;

  // Filter by selected subject + search query
  const filteredPapers = papers.filter((p) => {
    const matchesSubject = selectedSubject === 'All' || p.subject === selectedSubject;
    const query = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !query ||
      p.subject.toLowerCase().includes(query) ||
      p.semester.toLowerCase().includes(query);
    return matchesSubject && matchesSearch;
  });

  // PDF view URL
  const getFileUrl = (fileId: string) => {
    return storage.getFileView(APPWRITE_CONFIG.bucketId, fileId).toString();
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-100 text-slate-900">
      {/* Top Navbar */}
      <nav className="sticky top-0 z-10 bg-white/80 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm shadow-blue-600/20">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            </div>
            <span className="font-bold text-lg tracking-tight text-slate-900">PYQ Resource Hub</span>
          </div>
          <div className="flex items-center gap-3 text-xs sm:text-sm font-medium text-slate-600">
            <span className="px-3 py-1 rounded-full bg-slate-100 border border-slate-200">
              {papers.length} {papers.length === 1 ? 'Paper' : 'Papers'}
            </span>
            <span className="hidden sm:inline-block px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-100">
              {subjects.length - 1} Subjects
            </span>
          </div>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-10">
        {/* Hero Header */}
        <header className="text-center max-w-2xl mx-auto space-y-3">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
            Find & Share <span className="text-blue-600">Previous Year Papers</span>
          </h1>
          <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
            A clean repository to upload, organize, filter by subject, and view exam question papers in one place.
          </p>
        </header>

        {/* Upload Card */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-7 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Upload Question Paper</h2>
              <p className="text-xs text-slate-500 mt-0.5">PDF files only · Saved directly to Appwrite Cloud</p>
            </div>
          </div>

          <form onSubmit={handleUpload} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700">Subject</label>
                <input
                  type="text"
                  placeholder="e.g. DSA, OS, COA"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700">Semester</label>
                <input
                  type="text"
                  placeholder="e.g. Sem 3, Sem 4"
                  value={semester}
                  onChange={(e) => setSemester(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition"
                />
              </div>
            </div>

            <div className="border-2 border-dashed border-slate-200 hover:border-blue-400 rounded-xl p-4 bg-slate-50/60 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-blue-600 file:text-white hover:file:bg-blue-700 file:cursor-pointer file:transition"
              />
              {file && (
                <span className="text-xs font-medium text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-100 truncate max-w-xs">
                  {(file.size / 1024).toFixed(0)} KB selected
                </span>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-semibold py-3 rounded-xl text-sm shadow-sm shadow-blue-600/20 transition cursor-pointer disabled:cursor-not-allowed"
            >
              {loading ? 'Uploading PDF...' : 'Upload Paper'}
            </button>
          </form>

          {message && (
            <div
              className={`mt-4 px-4 py-2.5 rounded-xl text-sm font-medium border ${
                message.type === 'success'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : message.type === 'error'
                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                  : 'bg-blue-50 text-blue-700 border-blue-200'
              }`}
            >
              {message.text}
            </div>
          )}
        </section>

        {/* Browse Section */}
        <section className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            {/* Subject Filter Pills */}
            <div className="flex flex-wrap items-center gap-2">
              {subjects.map((sub) => (
                <button
                  key={sub}
                  onClick={() => setSelectedSubject(sub)}
                  className={`px-3.5 py-1.5 rounded-full text-sm font-medium border transition flex items-center gap-1.5 cursor-pointer ${
                    selectedSubject === sub
                      ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <span>{sub}</span>
                  <span
                    className={`text-xs px-1.5 py-0.5 rounded-full ${
                      selectedSubject === sub
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {getCountForSubject(sub)}
                  </span>
                </button>
              ))}
            </div>

            {/* Live Search */}
            <div className="relative w-full sm:w-64">
              <svg
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z" />
              </svg>
              <input
                type="text"
                placeholder="Search subject or semester..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition"
              />
            </div>
          </div>

          {/* Papers Grid */}
          {fetching ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-28 bg-slate-100 rounded-2xl animate-pulse" />
              ))}
            </div>
          ) : filteredPapers.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center space-y-1">
              <p className="text-slate-700 font-medium text-sm">No question papers found</p>
              <p className="text-slate-500 text-xs">Try clearing your search or upload a new PDF above.</p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredPapers.map((paper) => (
                <div
                  key={paper.$id}
                  className="group bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between gap-4 shadow-sm hover:shadow-md hover:border-blue-200 transition"
                >
                  <div className="flex items-start gap-3">
                    <div className="h-10 w-10 shrink-0 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-100">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                      </svg>
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-slate-900 truncate">{paper.subject}</h3>
                      <span className="inline-block mt-1 text-xs font-medium px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                        {paper.semester}
                      </span>
                    </div>
                  </div>

                  <a
                    href={getFileUrl(paper.fileId)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2 text-center bg-slate-900 group-hover:bg-blue-600 text-white text-sm font-medium rounded-xl transition flex items-center justify-center gap-1.5"
                  >
                    <span>View PDF</span>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M14 3h7v7m0-7L10 14M5 5h5M5 5v14h14v-5" />
                    </svg>
                  </a>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
