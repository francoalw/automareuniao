import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, FileText, List, Users, CheckSquare, AlertCircle, Globe } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import { useGeminiSummarizer } from '@/hooks/useGeminiSummarizer';
import ReactMarkdown from 'react-markdown';
import clsx from 'clsx';

export default function MeetingScribe() {
  const {
    isListening,
    transcript,
    interimTranscript,
    startListening,
    stopListening,
    error: speechError,
    language,
    setLanguage
  } = useSpeechRecognition();

  const {
    minutes,
    isUpdating,
    updateMinutes
  } = useGeminiSummarizer();

  const [lastUpdateLength, setLastUpdateLength] = useState(0);
  const transcriptEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll transcript
  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcript, interimTranscript]);

  // Trigger summarization periodically
  useEffect(() => {
    if (!isListening) return;

    const interval = setInterval(() => {
      if (transcript.length > lastUpdateLength + 100) { // Update every ~100 new chars
        updateMinutes(transcript);
        setLastUpdateLength(transcript.length);
      }
    }, 10000); // Check every 10 seconds

    return () => clearInterval(interval);
  }, [isListening, transcript, lastUpdateLength, updateMinutes]);

  // Manual trigger on stop
  useEffect(() => {
    if (!isListening && transcript.length > lastUpdateLength) {
      updateMinutes(transcript);
      setLastUpdateLength(transcript.length);
    }
  }, [isListening, transcript, lastUpdateLength, updateMinutes]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between sticky top-0 z-10 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-indigo-600 rounded-lg">
            <FileText className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-slate-900">AutomaReunião</h1>
            <p className="text-xs text-slate-500 font-medium">por BRUNO FERREIRA</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 bg-slate-100 rounded-full px-3 py-1.5 border border-slate-200">
            <Globe className="w-4 h-4 text-slate-500" />
            <select 
              value={language} 
              onChange={(e) => setLanguage(e.target.value)}
              className="bg-transparent text-sm font-medium text-slate-700 focus:outline-none cursor-pointer"
            >
              <option value="pt-BR">Português (Brasil)</option>
              <option value="en-US">English (US)</option>
              <option value="es-ES">Español</option>
            </select>
          </div>

          <button
            onClick={isListening ? stopListening : startListening}
            className={clsx(
              "flex items-center gap-2 px-4 py-2 rounded-full font-medium transition-all shadow-sm",
              isListening 
                ? "bg-red-100 text-red-700 hover:bg-red-200 border border-red-200" 
                : "bg-indigo-600 text-white hover:bg-indigo-700 border border-transparent"
            )}
          >
            {isListening ? (
              <>
                <MicOff className="w-4 h-4" />
                Stop Recording
              </>
            ) : (
              <>
                <Mic className="w-4 h-4" />
                Start Recording
              </>
            )}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col md:flex-row overflow-hidden">
        
        {/* Left Panel: Transcript */}
        <section className="flex-1 flex flex-col border-r border-slate-200 bg-white h-[50vh] md:h-auto overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-2">
              <FileText className="w-4 h-4" />
              Transcrição em Tempo Real
            </h2>
            {isListening && (
              <span className="flex items-center gap-1.5 text-xs font-medium text-red-600 animate-pulse">
                <span className="w-2 h-2 rounded-full bg-red-600"></span>
                Listening...
              </span>
            )}
          </div>
          
          <div className="flex-1 overflow-y-auto p-6 space-y-4 scroll-smooth">
            {transcript ? (
              <div className="prose prose-slate max-w-none">
                <p className="whitespace-pre-wrap text-slate-700 leading-relaxed">
                  {transcript}
                  <span className="text-slate-400 italic">{interimTranscript}</span>
                </p>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-400">
                <Mic className="w-12 h-12 mb-4 opacity-20" />
                <p>Click "Start Recording" to begin transcription.</p>
              </div>
            )}
            <div ref={transcriptEndRef} />
          </div>
          
          {speechError && (
            <div className="p-4 bg-red-50 border-t border-red-100 text-red-600 text-sm flex items-center gap-2">
              <AlertCircle className="w-4 h-4" />
              {speechError}
            </div>
          )}
        </section>

        {/* Right Panel: Minutes */}
        <section className="flex-1 flex flex-col bg-slate-50 h-[50vh] md:h-auto overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 bg-white flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-2">
              <List className="w-4 h-4" />
              Atas da Reunião
            </h2>
            {isUpdating && (
              <span className="text-xs font-medium text-indigo-600 flex items-center gap-1.5">
                <span className="w-3 h-3 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></span>
                Updating with Gemini...
              </span>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Cartão de Sumário */}
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-xl shadow-sm border border-slate-200 p-5"
            >
              <h3 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
                <FileText className="w-4 h-4 text-indigo-500" />
                Sumário
              </h3>
              <div className="text-slate-600 text-sm leading-relaxed">
                {minutes.summary ? (
                  <ReactMarkdown>{minutes.summary}</ReactMarkdown>
                ) : (
                  <span className="text-slate-400 italic">Waiting for content...</span>
                )}
              </div>
            </motion.div>

            {/* Cartão de Ações */}
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-white rounded-xl shadow-sm border border-slate-200 p-5"
            >
              <h3 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
                <CheckSquare className="w-4 h-4 text-emerald-500" />
                Ações
              </h3>
              {minutes.actionItems.length > 0 ? (
                <ul className="space-y-2">
                  {minutes.actionItems.map((item, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                      <input type="checkbox" className="mt-1 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <span className="text-slate-400 text-sm italic">No action items yet.</span>
              )}
            </motion.div>

            {/* Cartão de Decisões */}
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-white rounded-xl shadow-sm border border-slate-200 p-5"
            >
              <h3 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
                <List className="w-4 h-4 text-amber-500" />
                Decisões
              </h3>
              {minutes.decisions.length > 0 ? (
                <ul className="list-disc list-inside space-y-1 text-sm text-slate-700">
                  {minutes.decisions.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              ) : (
                <span className="text-slate-400 text-sm italic">No decisions recorded.</span>
              )}
            </motion.div>

            {/* Cartão de Participantes */}
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="bg-white rounded-xl shadow-sm border border-slate-200 p-5"
            >
              <h3 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-500" />
                Participantes da Reunião
              </h3>
              {minutes.attendees.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {minutes.attendees.map((person, i) => (
                    <span key={i} className="px-2 py-1 bg-slate-100 text-slate-600 text-xs rounded-md font-medium border border-slate-200">
                      {person}
                    </span>
                  ))}
                </div>
              ) : (
                <span className="text-slate-400 text-sm italic">No attendees identified.</span>
              )}
            </motion.div>
          </div>
        </section>
      </main>
    </div>
  );
}
